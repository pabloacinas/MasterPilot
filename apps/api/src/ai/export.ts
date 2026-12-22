import { z } from "zod";
import {
  discoverySchema,
  structuredPlanSchema,
  validateStructuredPlan,
} from "@masterpilot/contracts";

const snapshotSchema = z.object({
  id: z.uuid(),
  sessionId: z.uuid(),
  approvedAt: z.iso.datetime(),
  idea: z.object({ idea: z.string(), locale: z.enum(["es", "en"]) }),
  discovery: discoverySchema,
  plan: structuredPlanSchema,
});
export function approvedDocuments(input: unknown): Record<string, string> {
  const snapshot = snapshotSchema.parse(input);
  const { discovery, plan } = snapshot;
  if (discovery.contradictions.length || plan.unresolved.length)
    throw new Error("unresolved_decisions");
  validateStructuredPlan(discovery, plan);
  const es = snapshot.idea.locale === "es";
  const t = (spanish: string, english: string) => (es ? spanish : english);
  const requirements = discovery.requirements
    .map(
      (r) =>
        "### " +
        r.id +
        "\n" +
        r.description +
        "\n\n" +
        t("Obligatorio", "Mandatory") +
        ": " +
        (r.mandatory ? t("sí", "yes") : "no") +
        "\n",
    )
    .join("\n");
  const files: Record<string, string> = {
    "README.md":
      "# " +
      t(
        "Proyecto preparado por MasterPilot",
        "Project prepared by MasterPilot",
      ) +
      "\n\n" +
      snapshot.idea.idea +
      "\n\n" +
      t(
        "Lee AGENTS.md e implementa el plan aprobado; ejecuta pruebas y registra evidencias.",
        "Read AGENTS.md and implement the approved plan; run tests and record evidence.",
      ) +
      "\n",
    "SPEC.md":
      "# " +
      t("Especificación aprobada", "Approved specification") +
      "\n\n" +
      snapshot.idea.idea +
      "\n\n" +
      requirements +
      "\n## " +
      t("Supuestos aprobados", "Approved assumptions") +
      "\n" +
      (discovery.assumptions.map((a) => "- " + a).join("\n") ||
        t("Ninguno", "None")) +
      "\n",
    "ARCHITECTURE.md":
      "# " +
      t("Arquitectura", "Architecture") +
      "\n\n" +
      plan.architecture
        .map((item) => "## " + item.component + "\n" + item.rationale)
        .join("\n\n") +
      "\n",
    "PLAN.md":
      "# " +
      t("Plan de implementación", "Implementation plan") +
      "\n\n" +
      t(
        "Ejecuta cada tarea cuando sus dependencias estén completadas. Comprueba los requisitos y las pruebas vinculadas, registra la evidencia y comunica cualquier bloqueo.",
        "Run a task once its dependencies are complete. Verify linked requirements and tests, record evidence, and report blockers.",
      ) +
      "\n",
    "TASKS.md":
      "# " +
      t("Tareas", "Tasks") +
      "\n\n" +
      plan.tasks
        .map(
          (task) =>
            "- [ ] " +
            task.id +
            " — " +
            task.description +
            "\n  - " +
            t("Requisitos", "Requirements") +
            ": " +
            task.requirementIds.join(", ") +
            "\n  - " +
            t("Dependencias", "Dependencies") +
            ": " +
            (task.dependsOn.join(", ") || t("Ninguna", "None")),
        )
        .join("\n") +
      "\n",
    "TESTING.md":
      "# " +
      t("Pruebas de aceptación", "Acceptance tests") +
      "\n\n" +
      plan.tests
        .map(
          (test) =>
            "## " +
            test.id +
            " (" +
            test.requirementId +
            ")\n" +
            test.criterion +
            "\n\n" +
            t(
              "Resultado pendiente de ejecución. Evidencia pendiente.",
              "Execution result pending. Evidence pending.",
            ),
        )
        .join("\n\n") +
      "\n",
    "AGENTS.md":
      "# " +
      t("Instrucciones para el agente", "Agent instructions") +
      "\n\n" +
      t(
        "Lee SPEC.md, ARCHITECTURE.md, PLAN.md, TASKS.md y TESTING.md. Implementa los comportamientos aprobados, respeta las restricciones y sigue las dependencias. Ejecuta las pruebas; registra tareas completadas, bloqueos, cambios, reintentos y evidencias. No generes gastos ni amplíes alcance sin autorización.",
        "Read SPEC.md, ARCHITECTURE.md, PLAN.md, TASKS.md and TESTING.md. Implement approved behavior, respect constraints and dependencies. Run tests; record completed tasks, blockers, changes, retries and evidence. Do not incur costs or expand scope without authorization.",
      ) +
      "\n",
    ".masterpilot/plan.json": JSON.stringify(
      {
        schemaVersion: 1,
        snapshotId: snapshot.id,
        sessionId: snapshot.sessionId,
        approvedAt: snapshot.approvedAt,
        requirements: discovery.requirements.map(
          ({ id, description, mandatory }) => ({ id, description, mandatory }),
        ),
        architecture: plan.architecture,
        tasks: plan.tasks,
        tests: plan.tests,
        assumptions: discovery.assumptions,
      },
      null,
      2,
    ),
  };
  files["PROMPT.md"] =
    "# " +
    t("Encargo autocontenido", "Self-contained brief") +
    "\n\n" +
    Object.entries(files)
      .filter(([name]) => name.endsWith(".md"))
      .map(([name, value]) => "---\n## " + name + "\n\n" + value)
      .join("\n");
  return files;
}
