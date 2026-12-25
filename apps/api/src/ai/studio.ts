import { ZodError } from "zod";
import { and, eq, isNull, ne, or, lte } from "drizzle-orm";
import {
  steps,
  planningSections,
  type Command,
  type Studio,
  type Candidate,
} from "@masterpilot/contracts";
import { aiSessions as sessions, approvedSnapshots } from "../db/schema.ts";
import type { LocalDatabase } from "../db/local.ts";
import { getSession, type Session } from "./session.ts";
import { ProviderError, type AiProvider } from "./providers.ts";
import {
  explicitPriority,
  consultantRequest,
  instructionsVersion,
  sectionSchemas,
} from "./consultant.ts";
import {
  packageFiles,
  validateCandidate,
  validateImplementationCoverage,
  validateTaskCoverage,
} from "./package.ts";

function candidate(s: Studio): Candidate {
  if (!s.brief || !s.blueprint || !s.implementation)
    throw Error("approval_required");
  return {
    brief: s.brief,
    blueprint: s.blueprint,
    implementation: s.implementation,
  };
}
function prepare(current: Session, input: Command) {
  const s: Studio = structuredClone(
    current.studio ?? { revision: 0, turns: [], repairs: 0, events: [] },
  );
  if (current.archivedAt) throw Error("session_archived");
  if (s.revision !== input.revision) throw Error("session_changed");
  const action = input.action;
  if (action === "continue") {
    if (!s.pending) throw Error("session_changed");
  } else if (action === "prepare" || action === "repair") {
    if (!s.brief || s.brief.question || s.pending || current.approvedAt)
      throw Error("session_changed");
    if (action === "repair") {
      if (!s.review?.findings.some((f) => f.severity === "blocker"))
        throw Error("session_changed");
      s.feedback = JSON.stringify(s.review.findings);
      s.repairs++;
    } else if (s.review) throw Error("session_changed");
    delete s.review;
    if (s.blueprint) s.previousRequirements = s.blueprint.requirements;
    if (action === "repair") {
      delete s.blueprint;
      delete s.implementation;
    }
    s.pending = !s.blueprint
      ? "blueprint"
      : !s.implementation
        ? "implementation"
        : "review";
  } else {
    if (action === "start") {
      if (s.brief || s.pending) throw Error("session_changed");
    } else {
      if (
        !s.brief ||
        (action === "answer" && !input.answer) ||
        (action === "delegate" && !s.brief.question)
      )
        throw Error("session_changed");
      const es = current.idea.locale === "es";
      const answer =
        action === "delegate"
          ? es
            ? "Decide tú esta cuestión"
            : "Decide this question for me"
          : action === "finish"
            ? es
              ? "Decide tú todo lo pendiente y cierra la propuesta"
              : "Decide everything remaining and finish the brief"
            : input.answer;
      s.turns.push({
        action,
        answer,
        at: new Date().toISOString(),
        previous: s.brief,
      });
    }
    if (s.blueprint) s.previousRequirements = s.blueprint.requirements;
    delete s.feedback;
    delete s.review;
    delete s.planningDraft;
    s.repairs = 0;
    s.pending = "interview";
  }
  s.revision++;
  return s;
}

export async function runStudio(
  db: LocalDatabase,
  owner: string,
  id: string,
  input: Command,
  provider: AiProvider,
) {
  const current = await getSession(db, id, owner);
  const s = prepare(current, input);
  const step = s.pending!;
  const attempt = crypto.randomUUID();
  const before = current.studio ? JSON.stringify(current.studio) : null;
  const claim = db
    .update(sessions)
    .set({
      studioJson: JSON.stringify(s),
      attemptId: attempt,
      status: "running",
      leaseUntil: Date.now() + 150000,
      approvedAt: null,
      approvedSnapshotId: null,
      lastError: null,
      updatedAt: new Date().toISOString(),
    })
    .where(
      and(
        eq(sessions.id, id),
        eq(sessions.ownerId, owner),
        isNull(sessions.deletedAt),
        isNull(sessions.archivedAt),
        before ? eq(sessions.studioJson, before) : isNull(sessions.studioJson),
        current.approvedSnapshotId
          ? eq(sessions.approvedSnapshotId, current.approvedSnapshotId)
          : isNull(sessions.approvedSnapshotId),
        or(
          ne(sessions.status, "running"),
          lte(sessions.leaseUntil, Date.now()),
        ),
      ),
    )
    .run();
  if (!claim.changes) throw Error("session_busy");
  const sections =
    (provider.sectionedPlanning || s.planningDraft?.step === step) &&
    (step === "blueprint" || step === "implementation")
      ? planningSections[step]
      : undefined;
  const draft = s.planningDraft?.step === step ? s.planningDraft : undefined;
  const section = sections?.[draft?.next ?? 0];
  const start = Date.now();
  // Keep the reservation alive during slow inference, while preserving crash recovery.
  const heartbeat = setInterval(() => {
    db.update(sessions)
      .set({ leaseUntil: Date.now() + 150000 })
      .where(and(eq(sessions.id, id), eq(sessions.attemptId, attempt)))
      .run();
  }, 30000);
  heartbeat.unref();
  let error: string | null = null;
  const metrics = current.metrics;
  let failure: NonNullable<Studio["events"][number]["failure"]> | undefined;
  try {
    const result = await provider.generate(
      consultantRequest(current, s, step, section),
    );
    metrics.push({
      provider: provider.name,
      model: provider.model,
      usage: result.usage,
      latencyMs: Date.now() - start,
    });
    let output = result.output;
    if (
      section &&
      sections &&
      (step === "blueprint" || step === "implementation")
    ) {
      const fields: Record<string, unknown> = {
        ...draft?.fields,
        ...sectionSchemas[section].parse(output),
      };
      if (section === "tasks" && s.blueprint)
        validateTaskCoverage(
          s.blueprint,
          sectionSchemas.tasks.parse(fields).tasks,
        );
      if (section === "tests" && s.blueprint) {
        const tasks = sectionSchemas.tasks.parse(fields).tasks;
        const requirementIds = new Set(
          s.blueprint.requirements.map((requirement) => requirement.id),
        );
        const tests = sectionSchemas.tests
          .parse(fields)
          .tests.filter((test) => requirementIds.has(test.requirementId));
        validateImplementationCoverage(s.blueprint, { tasks, tests });
        fields.tests = tests;
      }
      const next = (draft?.next ?? 0) + 1;
      if (next < sections.length) {
        s.planningDraft = { step, next, fields };
      } else {
        output = fields;
      }
    }
    const waitingForSections =
      section && sections && (draft?.next ?? 0) + 1 < sections.length;
    switch (step) {
      case "interview": {
        const brief = steps.interview.parse(output);
        if (
          brief.question &&
          (s.turns.at(-1)?.action === "finish" ||
            s.turns.some(
              (t) => t.previous?.question?.prompt === brief.question?.prompt,
            ))
        )
          throw Error("invalid_response");
        if (
          !brief.question &&
          brief.decisions.some(
            (d) => d.status === "pending" || d.status === "conflict",
          )
        )
          throw Error("invalid_response");
        if (
          brief.decisions.some(
            (d) => d.turn !== undefined && d.turn > s.turns.length,
          )
        )
          throw Error("invalid_response");
        const evidence = JSON.stringify([
          current.idea,
          s.turns.map((t) => t.answer),
        ]);
        if (
          (brief.goal.match(/\d+(?:[.,]\d+)?\s*%/g) ?? []).some(
            (n) =>
              !evidence.replaceAll(" ", "").includes(n.replaceAll(" ", "")),
          )
        )
          throw Error("invalid_response");
        if (
          brief.question ||
          !s.blueprint ||
          !brief.updateFrom ||
          brief.updateFrom === "blueprint"
        )
          delete s.blueprint;
        if (!s.blueprint || brief.updateFrom !== "review")
          delete s.implementation;
        const priority = explicitPriority(s);
        if (
          priority &&
          !brief.goal.toLowerCase().includes(priority.toLowerCase())
        )
          brief.goal = priority;
        s.brief = brief;
        delete s.pending;
        break;
      }
      case "blueprint":
        if (waitingForSections) break;
        const spec = steps.blueprint.parse(output);
        if (
          new Set(spec.requirements.map((r) => r.id)).size !==
          spec.requirements.length
        )
          throw Error("invalid_response");
        for (const requirement of spec.requirements) {
          if (
            !spec.architecture.some(
              (a) => a.component === requirement.component,
            )
          )
            throw Error("invalid_response");
          const prior = s.previousRequirements?.find(
            (r) => r.description === requirement.description,
          );
          if (prior && prior.id !== requirement.id)
            throw Error("invalid_response");
        }
        s.blueprint = spec;
        delete s.planningDraft;
        s.pending = "implementation";
        break;
      case "implementation": {
        if (waitingForSections) break;
        const plan = steps.implementation.parse(output);
        validateCandidate({
          brief: s.brief!,
          blueprint: s.blueprint!,
          implementation: plan,
        });
        s.implementation = plan;
        delete s.planningDraft;
        s.pending = "review";
        delete s.feedback;
        break;
      }
      case "review": {
        const report = steps.review.parse(output);
        const c = candidate(s);
        const tests = c.implementation.tests.map((t) => t.criterion).join(" ");
        const es = current.idea.locale === "es";
        if (
          /oleadas|waves? of (?:zombies|enemies)|wave.based/i.test(
            current.idea.idea + " " + c.brief.summary,
          ) &&
          /zombi|surviv|superviv/i.test(current.idea.idea + " " + c.brief.goal)
        ) {
          const checks: [RegExp, string][] = [
            [
              /derrota|muert|morir|pierde la partida|vida.{0,30}(?:cero|0)|game over|defeat|death|zero health|dies/i,
              es ? "Derrota al perder la vida" : "Defeat at zero health",
            ],
            [
              /reinici|nueva partida|volver a jugar|restart|reset|replay|new game/i,
              es ? "Reinicio limpio tras perder" : "Clean restart after losing",
            ],
            [
              /siguiente oleada|oleada siguiente|oleada.{0,25}(?:segunda|2|aument|increment)|dificultad|progresi|next wave|second wave|wave 2|difficulty/i,
              es ? "Progresión entre oleadas" : "Progression between waves",
            ],
          ];
          for (const [pattern, rule] of checks)
            if (!pattern.test(tests))
              report.findings.push({
                severity: "blocker",
                location: "TESTING.md",
                evidence: rule,
                impact: es
                  ? "Falta una prueba explícita del ciclo de juego."
                  : "Missing explicit gameplay test.",
                fix: es
                  ? "Detalla la regla y comprueba su resultado observable."
                  : "Specify and test this observable rule.",
              });
        }
        packageFiles(candidate(s), current.idea.locale, id);
        s.review = report;
        delete s.pending;
        break;
      }
    }
  } catch (e) {
    const validationIssue =
      e instanceof Error &&
      /^(T-\d+ (depends on unknown task T-\d+|references unknown requirement R-\d+)|Missing (task|acceptance test) for R-\d+|Invalid (task|acceptance test) reference|Duplicate identifiers|Circular task dependency|Missing required coverage|Generic task or circular acceptance test|Milestones must reference every planned task and only planned tasks)$/.test(
        e.message,
      )
        ? e.message
        : undefined;
    if (
      section === "tests" &&
      validationIssue &&
      /^(Missing task|Invalid task|Circular task|Missing required coverage)/.test(
        validationIssue,
      )
    ) {
      delete s.planningDraft;
    }
    error =
      e instanceof ProviderError
        ? e.code
        : e instanceof Error && e.message === "sensitive_content"
          ? e.message
          : e instanceof ZodError
            ? "provider_schema_mismatch"
            : "invalid_response";
    failure = {
      code: error,
      validationIssue,
      ...(e instanceof ProviderError ? e.diagnostic : {}),
      ...(e instanceof ZodError
        ? {
            schemaIssues: e.issues.slice(0, 12).map((issue) => ({
              path: issue.path.join("."),
              code: issue.code,
            })),
          }
        : {}),
    };
  } finally {
    clearInterval(heartbeat);
  }
  s.events.push({
    revision: s.revision,
    step,
    provider: provider.name,
    model: provider.model,
    at: new Date().toISOString(),
    instructions: instructionsVersion,
    valid: !error,
    inputRevision: input.revision,
    failure,
    section,
    result: error ? undefined : step === "interview" ? s.brief : s[step],
  });
  const saved = db
    .update(sessions)
    .set({
      studioJson: JSON.stringify(s),
      metricsJson: JSON.stringify(metrics),
      attemptId: null,
      leaseUntil: 0,
      status: error ? "paused" : s.review ? "complete" : "ready",
      lastError: error,
      updatedAt: new Date().toISOString(),
    })
    .where(and(eq(sessions.id, id), eq(sessions.attemptId, attempt)))
    .run();
  if (!saved.changes) throw Error("session_changed");
  return getSession(db, id, owner);
}

export function preview(session: Session, revision: number) {
  const s = session.studio;
  if (
    !s ||
    s.revision !== revision ||
    !s.review ||
    s.pending ||
    session.archivedAt ||
    s.review.findings.some((f) => f.severity === "blocker")
  )
    throw Error("approval_required");
  return packageFiles(
    candidate(s),
    session.idea.locale,
    session.id + "-" + revision,
  );
}
export async function signOff(
  db: LocalDatabase,
  owner: string,
  id: string,
  revision: number,
) {
  const session = await getSession(db, id, owner);
  const files = preview(session, revision);
  if (session.approvedSnapshotId) return session;
  const snapshot = crypto.randomUUID();
  const now = new Date().toISOString();
  db.transaction((tx) => {
    const changed = tx
      .update(sessions)
      .set({ approvedSnapshotId: snapshot, approvedAt: now, updatedAt: now })
      .where(
        and(
          eq(sessions.id, id),
          eq(sessions.ownerId, owner),
          eq(sessions.status, "complete"),
          eq(sessions.studioJson, JSON.stringify(session.studio)),
          isNull(sessions.approvedSnapshotId),
          isNull(sessions.deletedAt),
          isNull(sessions.archivedAt),
        ),
      )
      .run();
    if (!changed.changes) throw Error("session_changed");
    tx.insert(approvedSnapshots)
      .values({
        id: snapshot,
        sessionId: id,
        createdAt: now,
        contentJson: JSON.stringify({
          files,
          revision,
          review: session.studio!.review,
          events: session.studio!.events.map(({ result, ...event }) => event),
        }),
      })
      .run();
  });
  return getSession(db, id, owner);
}
export function readFiles(
  db: LocalDatabase,
  owner: string,
  id: string,
  snapshot: string,
) {
  const row = db
    .select({ content: approvedSnapshots.contentJson })
    .from(approvedSnapshots)
    .innerJoin(sessions, eq(sessions.id, approvedSnapshots.sessionId))
    .where(
      and(
        eq(sessions.id, id),
        eq(sessions.ownerId, owner),
        eq(sessions.approvedSnapshotId, snapshot),
        eq(approvedSnapshots.id, snapshot),
        isNull(sessions.deletedAt),
        isNull(sessions.archivedAt),
      ),
    )
    .get();
  const approved = row && JSON.parse(row.content);
  if (!approved?.files || !approved.review) throw Error("approval_required");
  return approved.files as Record<string, string>;
}
