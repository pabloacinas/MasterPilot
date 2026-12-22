import { z } from "zod";

export const aiIdeaSchema = z.object({
  idea: z.string().trim().min(1).max(4000),
  context: z.string().trim().max(8000).default(""),
  locale: z.enum(["es", "en"]),
});
export type AiIdea = z.infer<typeof aiIdeaSchema>;

const requirementId = z.string().regex(/^R-\d+$/);
const taskId = z.string().regex(/^T-\d+$/);
const testId = z.string().regex(/^P-\d+$/);
const shortText = z.string().trim().min(1).max(1000);

export const discoverySchema = z.object({
  requirements: z
    .array(
      z.object({
        id: requirementId,
        description: shortText,
        mandatory: z.boolean(),
        source: shortText,
      }),
    )
    .min(1)
    .max(20),
  contradictions: z
    .array(
      z.object({
        first: shortText,
        second: shortText,
        question: shortText,
      }),
    )
    .max(10),
  questions: z.array(shortText).max(10),
  assumptions: z.array(shortText).max(10),
});
export type Discovery = z.infer<typeof discoverySchema>;

export const structuredPlanSchema = z.object({
  architecture: z
    .array(z.object({ component: shortText, rationale: shortText }))
    .min(1)
    .max(15),
  tasks: z
    .array(
      z.object({
        id: taskId,
        description: shortText,
        requirementIds: z.array(requirementId).min(1),
        dependsOn: z.array(taskId),
      }),
    )
    .min(1)
    .max(30),
  tests: z
    .array(
      z.object({
        id: testId,
        requirementId,
        criterion: shortText,
      }),
    )
    .min(1)
    .max(30),
  unresolved: z.array(shortText).max(20),
});
export type StructuredPlan = z.infer<typeof structuredPlanSchema>;

export const tokenUsageSchema = z.object({
  inputTokens: z.number().int().nonnegative(),
  outputTokens: z.number().int().nonnegative(),
});
export type TokenUsage = z.infer<typeof tokenUsageSchema>;

export const generationMetricsSchema = z.object({
  provider: z.enum(["mock", "gemini", "openai-compatible", "anthropic"]),
  model: shortText,
  latencyMs: z.number().nonnegative(),
  usage: tokenUsageSchema.nullable(),
});
export type GenerationMetrics = z.infer<typeof generationMetricsSchema>;
export type AiStage = "discovery" | "plan";

export function validateStructuredPlan(
  discovery: Discovery,
  plan: StructuredPlan,
): void {
  const requirements = new Set(discovery.requirements.map((r) => r.id));
  const tasks = new Map(plan.tasks.map((t) => [t.id, t]));
  const tests = new Set(plan.tests.map((t) => t.id));
  if (
    requirements.size !== discovery.requirements.length ||
    tasks.size !== plan.tasks.length ||
    tests.size !== plan.tests.length
  )
    throw new Error("Duplicate identifiers");
  for (const task of plan.tasks) {
    if (
      task.requirementIds.some((id) => !requirements.has(id)) ||
      task.dependsOn.some((id) => !tasks.has(id))
    )
      throw new Error("Invalid task reference");
  }
  if (plan.tests.some((test) => !requirements.has(test.requirementId)))
    throw new Error("Invalid acceptance test reference");
  for (const requirement of discovery.requirements.filter((r) => r.mandatory)) {
    if (
      !plan.tasks.some((t) => t.requirementIds.includes(requirement.id)) ||
      !plan.tests.some((t) => t.requirementId === requirement.id)
    )
      throw new Error("Missing required coverage");
  }
  for (const question of [
    ...discovery.questions,
    ...discovery.contradictions.map((c) => c.question),
  ]) {
    if (!plan.unresolved.includes(question))
      throw new Error("Unresolved question omitted");
  }
  const done = new Set<string>();
  function visit(id: string, active: Set<string>) {
    if (active.has(id)) throw new Error("Circular task dependency");
    if (done.has(id)) return;
    const next = new Set([...active, id]);
    for (const dep of tasks.get(id)!.dependsOn) visit(dep, next);
    done.add(id);
  }
  for (const id of tasks.keys()) visit(id, new Set());
}
