import type { LocalDatabase } from "../db/local.ts";
import { and, eq, isNull, isNotNull, lte, or, ne, desc } from "drizzle-orm";
import {
  aiIdeaSchema,
  discoverySchema,
  structuredPlanSchema,
  generationMetricsSchema,
  validateStructuredPlan,
  type AiIdea,
  type Discovery,
  type StructuredPlan,
  type GenerationMetrics,
} from "@masterpilot/contracts";
import { aiSessions, approvedSnapshots } from "../db/schema.ts";
import { buildRequest, ProviderError, type AiProvider } from "./providers.ts";

import { z } from "zod";

export type Session = {
  studio: import("@masterpilot/contracts").Studio | null;
  id: string;
  title: string;
  experimentKind: "project" | "synthetic";
  archivedAt: string | null;
  idea: AiIdea;
  status: "ready" | "running" | "paused" | "complete";
  discovery: Discovery | null;
  plan: StructuredPlan | null;
  metrics: GenerationMetrics[];
  lastError: string | null;
  approvedAt: string | null;
  approvedSnapshotId: string | null;
  clarifications: {
    answer: string;
    at: string;
    previousDiscovery: Discovery | null;
  }[];
};

const statusSchema = z.enum(["ready", "running", "paused", "complete"]);

function decode(row: typeof aiSessions.$inferSelect): Session {
  return {
    id: row.id,
    studio: row.studioJson ? JSON.parse(row.studioJson) : null,
    title: row.title ?? row.idea.slice(0, 80),
    experimentKind: z.enum(["project", "synthetic"]).parse(row.experimentKind),
    archivedAt: row.archivedAt,
    idea: aiIdeaSchema.parse({
      idea: row.idea,
      context: row.context,
      locale: row.locale,
    }),
    status: statusSchema.parse(row.status),
    discovery: row.discoveryJson
      ? discoverySchema.parse(JSON.parse(row.discoveryJson))
      : null,
    plan: row.planJson
      ? structuredPlanSchema.parse(JSON.parse(row.planJson))
      : null,
    metrics: z
      .array(generationMetricsSchema)
      .parse(JSON.parse(row.metricsJson)),
    lastError: row.lastError,
    approvedAt: row.approvedAt,
    approvedSnapshotId: row.approvedSnapshotId,
    clarifications: JSON.parse(row.clarificationsJson),
  };
}

export async function createSession(
  db: LocalDatabase,
  ownerId: string,
  input: AiIdea,
  experimentKind: "project" | "synthetic" = "project",
): Promise<Session> {
  if (!ownerId) throw new Error("Missing session owner");
  const idea = aiIdeaSchema.parse(input);
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  db.insert(aiSessions)
    .values({
      id,
      ownerId,
      ...idea,
      title: idea.idea.slice(0, 80),
      experimentKind,
      status: "ready",
      createdAt: now,
      updatedAt: now,
    })
    .run();
  return getSession(db, id, ownerId);
}

export async function getSession(
  db: LocalDatabase,
  id: string,
  ownerId: string,
): Promise<Session> {
  const row = db
    .select()
    .from(aiSessions)
    .where(
      and(
        eq(aiSessions.id, id),
        eq(aiSessions.ownerId, ownerId),
        isNull(aiSessions.deletedAt),
      ),
    )
    .get();
  if (!row) throw new Error("Session not found");
  return decode(row);
}

const LEASE_MS = 180_000;

export async function advanceSession(
  db: LocalDatabase,
  ownerId: string,
  id: string,
  provider: AiProvider,
): Promise<Session> {
  const current = await getSession(db, id, ownerId);
  if (current.archivedAt) throw new Error("session_archived");
  if (current.status === "complete") return current;
  if (current.discovery?.contradictions.length) return current;
  const stage = current.discovery ? "plan" : "discovery";
  const request = buildRequest(
    stage,
    current.idea,
    current.discovery ?? undefined,
    current.clarifications,
  );
  const attempt = crypto.randomUUID();
  const now = new Date();
  const ownerCondition = and(
    eq(aiSessions.id, id),
    eq(aiSessions.ownerId, ownerId),
  );
  const claim = db
    .update(aiSessions)
    .set({
      status: "running",
      attemptId: attempt,
      leaseUntil: now.getTime() + LEASE_MS,
      lastError: null,
      updatedAt: now.toISOString(),
    })
    .where(
      and(
        ownerCondition,
        isNull(aiSessions.planJson),
        stage === "discovery"
          ? isNull(aiSessions.discoveryJson)
          : isNotNull(aiSessions.discoveryJson),
        or(
          ne(aiSessions.status, "running"),
          lte(aiSessions.leaseUntil, now.getTime()),
        ),
      ),
    )
    .returning({ id: aiSessions.id })
    .all();
  if (!claim.length) return getSession(db, id, ownerId);

  let metrics: GenerationMetrics | null = null;
  const ownsAttempt = and(ownerCondition, eq(aiSessions.attemptId, attempt));
  try {
    const started = Date.now();
    const response = await provider.generate(request);
    metrics = generationMetricsSchema.parse({
      provider: provider.name,
      model: provider.model,
      latencyMs: Date.now() - started,
      usage: response.usage,
    });
    let changes: Partial<typeof aiSessions.$inferInsert>;
    if (stage === "discovery") {
      const discovery = discoverySchema.parse(response.output);
      if (
        new Set(discovery.requirements.map((r) => r.id)).size !==
        discovery.requirements.length
      )
        throw new ProviderError("invalid_response");
      changes = {
        discoveryJson: JSON.stringify(discovery),
        status: discovery.contradictions.length ? "paused" : "ready",
      };
    } else {
      const plan = structuredPlanSchema.parse(response.output);
      validateStructuredPlan(current.discovery!, plan);
      changes = { planJson: JSON.stringify(plan), status: "complete" };
    }
    db.update(aiSessions)
      .set({
        ...changes,
        metricsJson: JSON.stringify([...current.metrics, metrics]),
        attemptId: null,
        leaseUntil: 0,
        lastError:
          changes.status === "paused" ? "clarification_required" : null,
        updatedAt: new Date().toISOString(),
      })
      .where(ownsAttempt)
      .run();
  } catch (error) {
    db.update(aiSessions)
      .set({
        status: "paused",
        lastError:
          error instanceof ProviderError ? error.code : "invalid_response",
        metricsJson: JSON.stringify(
          metrics ? [...current.metrics, metrics] : current.metrics,
        ),
        attemptId: null,
        leaseUntil: 0,
        updatedAt: new Date().toISOString(),
      })
      .where(ownsAttempt)
      .run();
  }
  return getSession(db, id, ownerId);
}

export function listSessions(db: LocalDatabase, ownerId: string): Session[] {
  return db
    .select()
    .from(aiSessions)
    .where(and(eq(aiSessions.ownerId, ownerId), isNull(aiSessions.deletedAt)))
    .orderBy(desc(aiSessions.updatedAt))
    .all()
    .map(decode);
}

export async function clarifySession(
  db: LocalDatabase,
  ownerId: string,
  id: string,
  raw: string,
): Promise<Session> {
  const current = await getSession(db, id, ownerId);
  const answer = z.string().trim().min(1).max(4000).parse(raw);
  if (current.archivedAt) throw new Error("session_archived");
  if (current.status === "running") throw new Error("session_busy");
  const now = new Date().toISOString();
  db.update(aiSessions)
    .set({
      status: "ready",
      discoveryJson: null,
      planJson: null,
      lastError: null,
      attemptId: null,
      leaseUntil: 0,
      approvedAt: null,
      approvedSnapshotId: null,
      clarificationsJson: JSON.stringify([
        ...current.clarifications,
        { answer, at: now, previousDiscovery: current.discovery },
      ]),
      updatedAt: now,
    })
    .where(
      and(
        eq(aiSessions.id, id),
        eq(aiSessions.ownerId, ownerId),
        ne(aiSessions.status, "running"),
      ),
    )
    .run();
  return getSession(db, id, ownerId);
}

export async function approveSession(
  db: LocalDatabase,
  ownerId: string,
  id: string,
): Promise<Session> {
  const current = await getSession(db, id, ownerId);
  if (current.archivedAt) throw new Error("session_archived");
  if (current.approvedSnapshotId) return current;
  if (
    current.status !== "complete" ||
    !current.discovery ||
    !current.plan ||
    current.discovery.contradictions.length ||
    current.plan.unresolved.length
  )
    throw new Error("unresolved_decisions");
  validateStructuredPlan(current.discovery, current.plan);
  const approvedAt = new Date().toISOString();
  const snapshotId = crypto.randomUUID();
  db.transaction((tx) => {
    const row = tx
      .select()
      .from(aiSessions)
      .where(and(eq(aiSessions.id, id), eq(aiSessions.ownerId, ownerId)))
      .get();
    if (
      !row ||
      row.archivedAt ||
      row.status !== "complete" ||
      row.planJson !== JSON.stringify(current.plan) ||
      row.discoveryJson !== JSON.stringify(current.discovery) ||
      row.approvedSnapshotId
    )
      throw new Error("session_changed");
    tx.insert(approvedSnapshots)
      .values({
        id: snapshotId,
        sessionId: id,
        contentJson: JSON.stringify({
          id: snapshotId,
          sessionId: id,
          approvedAt,
          idea: { idea: current.idea.idea, locale: current.idea.locale },
          discovery: current.discovery,
          plan: current.plan,
        }),
        createdAt: approvedAt,
      })
      .run();
    tx.update(aiSessions)
      .set({
        approvedAt,
        approvedSnapshotId: snapshotId,
        updatedAt: approvedAt,
      })
      .where(eq(aiSessions.id, id))
      .run();
  });
  return getSession(db, id, ownerId);
}

export async function getApprovedSnapshot(
  db: LocalDatabase,
  ownerId: string,
  id: string,
) {
  const current = await getSession(db, id, ownerId);
  if (!current.approvedSnapshotId) throw new Error("approval_required");
  const row = db
    .select()
    .from(approvedSnapshots)
    .where(
      and(
        eq(approvedSnapshots.id, current.approvedSnapshotId),
        eq(approvedSnapshots.sessionId, id),
      ),
    )
    .get();
  if (!row) throw new Error("approval_required");
  return JSON.parse(row.contentJson) as unknown;
}

export async function renameSession(
  db: LocalDatabase,
  ownerId: string,
  id: string,
  name: string,
) {
  const current = await getSession(db, id, ownerId);
  const title = z.string().trim().min(1).max(100).parse(name);
  db.update(aiSessions)
    .set({ title, updatedAt: new Date().toISOString() })
    .where(and(eq(aiSessions.id, current.id), eq(aiSessions.ownerId, ownerId)))
    .run();
  return getSession(db, id, ownerId);
}
export async function archiveSession(
  db: LocalDatabase,
  ownerId: string,
  id: string,
  archived: boolean,
) {
  const current = await getSession(db, id, ownerId);
  if (current.status === "running") throw new Error("session_busy");
  db.update(aiSessions)
    .set({
      archivedAt: archived ? new Date().toISOString() : null,
      updatedAt: new Date().toISOString(),
    })
    .where(and(eq(aiSessions.id, id), eq(aiSessions.ownerId, ownerId)))
    .run();
  return getSession(db, id, ownerId);
}
export async function duplicateSession(
  db: LocalDatabase,
  ownerId: string,
  id: string,
) {
  const current = await getSession(db, id, ownerId);
  const next = await createSession(
    db,
    ownerId,
    current.idea,
    current.experimentKind,
  );
  db.update(aiSessions)
    .set({
      studioJson: current.studio ? JSON.stringify(current.studio) : null,
      discoveryJson: current.discovery
        ? JSON.stringify(current.discovery)
        : null,
      clarificationsJson: JSON.stringify(current.clarifications),
      status: current.studio?.review ? "complete" : "ready",
      metricsJson: JSON.stringify(current.metrics),
    })
    .where(eq(aiSessions.id, next.id))
    .run();
  return renameSession(
    db,
    ownerId,
    next.id,
    (current.title + " (copia)").slice(0, 100),
  );
}
export async function deleteSession(
  db: LocalDatabase,
  ownerId: string,
  id: string,
) {
  const current = await getSession(db, id, ownerId);
  if (current.status === "running") throw new Error("session_busy");
  db.update(aiSessions)
    .set({
      deletedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })
    .where(and(eq(aiSessions.id, id), eq(aiSessions.ownerId, ownerId)))
    .run();
}
