import { test } from "node:test";
import assert from "node:assert/strict";
import {
  answer,
  approve,
  documents,
  generatePlan,
  loadProject,
  newProject,
  pending,
  questions,
  validatePlan,
} from "../src/engine.ts";

function fill(idea: string) {
  let project = newProject(idea);
  while (pending(project).length)
    project = answer(project, pending(project)[0].id, "", "delegated");
  return project;
}

test("interview selects booking branches from the earlier answer", () => {
  let project = newProject("App para reservar mesas");
  assert.ok(questions(project).find((q) => q.id === "availability"));
  assert.ok(!questions(project).find((q) => q.id === "confirmation"));
  project = answer(project, "availability", "Ofrecer otra hora");
  project = answer(
    project,
    "confirmation",
    "Sí, solo confirmar tras su aceptación",
  );
  assert.equal(project.decisions.confirmation.status, "confirmed");
  project = answer(project, "availability", "Lista de espera");
  assert.ok(!questions(project).find((q) => q.id === "confirmation"));
  assert.equal(project.decisions.confirmation, undefined);
});

test("generic projects do not receive booking questions; shared projects receive roles", () => {
  const personal = newProject("Mi diario privado");
  assert.ok(questions(personal).some((q) => q.id === "exceptions"));
  assert.ok(!questions(personal).some((q) => q.id === "roles"));
  const team = answer(personal, "audience", "Un equipo pequeño");
  assert.ok(questions(team).some((q) => q.id === "roles"));
});

test("approval is explicit and revisions invalidate it", () => {
  assert.throws(() => approve(newProject("Idea")));
  let project = approve(fill("App para reservar mesas"));
  assert.ok(project.approvedAt);
  project = answer(project, "workflow", "Crear y aceptar una reserva");
  assert.equal(project.approvedAt, null);
  assert.throws(() => generatePlan(project));
});

test("each approved decision has requirement, task, test and export trace", () => {
  const project = approve(fill("App para reservar mesas"));
  const plan = generatePlan(project);
  assert.equal(plan.requirements.length, plan.decisions.length);
  assert.equal(plan.requirements.length, plan.tasks.length);
  assert.equal(plan.requirements.length, plan.tests.length);
  assert.ok(
    plan.tests.some((t) =>
      t.criterion.includes("no debe existir una reserva confirmada"),
    ),
  );
  const result = documents(project);
  assert.deepEqual(Object.keys(result), [
    "README.md",
    "SPEC.md",
    "ARCHITECTURE.md",
    "PLAN.md",
    "TASKS.md",
    "AGENTS.md",
    "TESTING.md",
    "masterpilot.json",
    "PROMPT.md",
  ]);
  assert.equal(JSON.parse(result["masterpilot.json"]).projectId, project.id);
  assert.match(result["PROMPT.md"], /App para reservar mesas/);
  assert.throws(
    () => validatePlan({ ...plan, tasks: plan.tasks.slice(1) }),
    /cobertura/,
  );
  const cyclic = structuredClone(plan);
  cyclic.tasks[0].dependsOn = [cyclic.tasks.at(-1)!.id];
  assert.throws(() => validatePlan(cyclic), /circular/);
});

test("local data roundtrips and corrupted data is rejected", () => {
  const project = approve(fill("Aplicación de inventario"));
  assert.deepEqual(loadProject(JSON.stringify(project)), project);
  assert.throws(() => loadProject('{"version":1}'));
  assert.throws(() => loadProject("null"));
});
