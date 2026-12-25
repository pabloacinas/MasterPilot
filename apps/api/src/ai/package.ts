import { type Candidate, validateStructuredPlan } from "@masterpilot/contracts";

export function validateTaskCoverage(
  blueprint: Candidate["blueprint"],
  tasks: Candidate["implementation"]["tasks"],
) {
  const taskIds = new Set(tasks.map((task) => task.id));
  const requirementIds = new Set(
    blueprint.requirements.map((requirement) => requirement.id),
  );
  for (const task of tasks) {
    const invalidDependency = task.dependsOn.find((id) => !taskIds.has(id));
    if (invalidDependency)
      throw Error(task.id + " depends on unknown task " + invalidDependency);
    const invalidRequirement = task.requirementIds.find(
      (id) => !requirementIds.has(id),
    );
    if (invalidRequirement)
      throw Error(
        task.id + " references unknown requirement " + invalidRequirement,
      );
  }
  for (const requirement of blueprint.requirements) {
    if (!tasks.some((task) => task.requirementIds.includes(requirement.id)))
      throw Error("Missing task for " + requirement.id);
  }
}

export function validateImplementationCoverage(
  b: Candidate["blueprint"],
  p: Pick<Candidate["implementation"], "tasks" | "tests">,
) {
  validateTaskCoverage(b, p.tasks);
  for (const r of b.requirements) {
    if (!p.tests.some((t) => t.requirementId === r.id))
      throw Error("Missing acceptance test for " + r.id);
  }
  const discovery = {
    requirements: b.requirements,
    questions: [],
    assumptions: [],
    contradictions: [],
  };
  validateStructuredPlan(discovery, {
    ...p,
    architecture: b.architecture,
    unresolved: [],
  });
  if (
    p.tests.some((t) =>
      b.requirements.some(
        (r) => r.description.toLowerCase() === t.criterion.toLowerCase(),
      ),
    ) ||
    /resolver e implementar qué debe hacer|demostrar con evidencia que se cumple la decisión/i.test(
      JSON.stringify(p),
    ) ||
    /\b(TBD|TODO)\b/u.test(JSON.stringify(p))
  )
    throw Error("Generic task or circular acceptance test");
}

export function validateCandidate({
  blueprint,
  implementation,
  brief,
}: Candidate) {
  validateImplementationCoverage(blueprint, implementation);
  const ordered = implementation.milestones.flatMap((m) => m.taskIds);
  const taskIds = new Set(implementation.tasks.map((t) => t.id));
  if (
    brief.question ||
    ordered.some((id) => !taskIds.has(id)) ||
    implementation.tasks.some((t) => !ordered.includes(t.id))
  )
    throw Error(
      "Milestones must reference every planned task and only planned tasks",
    );
}
export function packageFiles(candidate: Candidate, locale: string, id: string) {
  validateCandidate(candidate);
  const { brief, blueprint: b, implementation: p } = candidate;
  const tr = (es: string, en: string) => (locale === "es" ? es : en);
  const doc = (...parts: string[]) => parts.join("\n\n") + "\n";
  const list = (items: string[]) => items.map((i) => "- " + i).join("\n");
  const files: Record<string, string> = {
    "README.md": doc(
      "# " + brief.goal,
      brief.summary,
      brief.example,
      "## " + tr("Inicio local", "Local setup"),
      b.setup,
    ),
    "SPEC.md": doc(
      "# " + tr("Experiencia", "Experience"),
      brief.audience,
      brief.goal,
      brief.example,
      list(brief.decisions.map((d) => d.choice + " — " + d.reason)),
      list(brief.constraints),
      "## " + tr("Fuera de la primera versión", "Out of scope"),
      list(brief.excluded),
      ...b.requirements.map(
        (r) =>
          "### " +
          r.id +
          " · " +
          (r.mandatory
            ? tr("Obligatorio", "Required")
            : tr("Opcional", "Optional")) +
          "\n" +
          r.description +
          "\n" +
          [r.source, r.component, r.scenario].filter(Boolean).join("\n\n"),
      ),
    ),
    "ARCHITECTURE.md": doc(
      ...b.architecture.map((a) => "## " + a.component + "\n" + a.rationale),
      b.security,
      b.setup,
    ),
    "DESIGN.md": doc(
      b.design,
      ...brief.sketch.map(
        (s) => "## " + s.screen + "\n" + s.content + " → " + s.action,
      ),
    ),
    "PLAN.md": doc(
      ...p.milestones.map(
        (m, i) =>
          "## " +
          (i + 1) +
          ". " +
          m.outcome +
          "\n" +
          m.taskIds.join(", ") +
          "\n" +
          m.demo,
      ),
    ),
    "TASKS.md": doc(
      ...p.tasks.map(
        (t) =>
          "- [ ] " +
          t.id +
          " · " +
          t.requirementIds.join(", ") +
          "\n  " +
          t.description +
          (t.dependsOn.length
            ? "\n  " + tr("Requiere ", "Requires ") + t.dependsOn.join(", ")
            : ""),
      ),
    ),
    "TESTING.md": doc(
      b.setup,
      ...p.tests.map(
        (t) => "## " + t.id + " (" + t.requirementId + ")\n" + t.criterion,
      ),
    ),
    "AGENTS.md": doc(
      tr(
        "Implementa el producto completo siguiendo SPEC.md, DESIGN.md y ARCHITECTURE.md. Sigue PLAN.md y TASKS.md hasta completar los hitos. Ejecuta TESTING.md y registra evidencias por identificador. Corrige fallos y repite. Detente solo ante un bloqueo externo real y documenta qué falta. Solicita permiso antes de gastar o publicar.",
        "Build the complete product from SPEC.md, DESIGN.md and ARCHITECTURE.md. Follow PLAN.md and TASKS.md through all milestones. Run TESTING.md and record evidence by ID. Fix failures and repeat. Stop only for a real external blocker and document the missing prerequisite. Ask before spending or publishing.",
      ),
      p.instructions,
    ),
    ".masterpilot/plan.json": JSON.stringify(
      { version: 2, id, ...candidate },
      null,
      2,
    ),
  };
  if (b.database) files["DATABASE.md"] = b.database;
  if (b.api) files["API.md"] = b.api;
  files["PROMPT.md"] =
    tr(
      "Implementa y verifica este encargo completo.",
      "Implement and verify this complete project.",
    ) +
    "\n" +
    Object.entries(files)
      .filter(([key]) => key.endsWith(".md"))
      .map(([k, v]) => "\n## " + k + "\n" + v)
      .join("\n");
  if (
    /(?:sk-[a-z0-9_-]{20,}|AQ\.[\w-]{25,}|AIza[\w-]{30,}|gh[pousr]_[\w-]{20,}|github_pat_|-----BEGIN .*PRIVATE KEY)/i.test(
      JSON.stringify(files),
    )
  )
    throw Error("sensitive_content");
  return files;
}
