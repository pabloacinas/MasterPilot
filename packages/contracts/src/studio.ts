import { z } from "zod";
import { discoverySchema, structuredPlanSchema } from "./ai.ts";

const text = z.string().trim().min(1);
const question = z
  .object({
    prompt: text,
    options: z
      .array(z.object({ label: text, effect: text }))
      .min(2)
      .max(5),
    recommended: z.number().int().min(0).describe("zero-based index"),
    reason: text,
  })
  .refine(
    (q) =>
      q.recommended < q.options.length &&
      new Set(q.options.map((o) => o.label.toLowerCase())).size ===
        q.options.length,
  );
export const interview = z.object({
  updateFrom: z
    .enum(["blueprint", "implementation", "review"])
    .optional()
    .describe("First stage affected by the latest correction"),
  summary: text,
  audience: text,
  goal: text,
  constraints: z.array(text),
  excluded: z.array(text),
  decisions: z.array(
    z.object({
      choice: text,
      reason: text,
      source: z.enum(["client", "studio", "delegated"]),
      status: z
        .enum([
          "confirmed",
          "proposed",
          "delegated",
          "pending",
          "conflict",
          "replaced",
        ])
        .optional(),
      turn: z
        .number()
        .int()
        .nonnegative()
        .optional()
        .describe("0 for initial idea, otherwise 1-based answer number"),
    }),
  ),
  example: text,
  sketch: z
    .array(z.object({ screen: text, content: text, action: text }))
    .max(5),
  question: question.nullable(),
});
export const blueprint = z.object({
  requirements: z
    .array(
      discoverySchema.shape.requirements.element.extend({
        description: text,
        source: text,
        component: text.describe("Exact component name from architecture"),
        scenario: text.describe(
          "Trigger, user action and observable outcome or failure",
        ),
      }),
    )
    .min(1),
  architecture: structuredPlanSchema.shape.architecture.element
    .extend({ component: text, rationale: text })
    .array()
    .min(1),
  design: text,
  setup: text,
  security: text,
  database: text.nullable(),
  api: text.nullable(),
});
export const implementation = z.object({
  tasks: structuredPlanSchema.shape.tasks.element
    .extend({ description: text })
    .array()
    .min(1),
  tests: structuredPlanSchema.shape.tests.element
    .extend({ criterion: z.string().trim().min(1) })
    .array()
    .min(1),
  milestones: z
    .array(
      z.object({ outcome: text, taskIds: z.array(text).min(1), demo: text }),
    )
    .min(1),
  instructions: text,
});
export const review = z.object({
  assessment: text,
  findings: z.array(
    z.object({
      location: text,
      evidence: text,
      impact: text,
      fix: text,
      severity: z.enum(["blocker", "advice"]),
    }),
  ),
});
export const steps = { interview, blueprint, implementation, review };
export type Step = keyof typeof steps;
export type Brief = z.infer<typeof interview>;
export type Candidate = {
  brief: Brief;
  blueprint: z.infer<typeof blueprint>;
  implementation: z.infer<typeof implementation>;
};
export const planningSections = {
  blueprint: ["architecture", "requirements", "design"],
  implementation: ["tasks", "tests", "handoff"],
} as const;
export type PlanningStep = keyof typeof planningSections;
export type PlanningSection = (typeof planningSections)[PlanningStep][number];

export function usesSectionedPlanning(profile: {
  kind: string;
  baseUrl: string;
  model: string;
}) {
  return (
    profile.kind === "openai-compatible" &&
    profile.baseUrl.startsWith("https://api.apimart.ai/") &&
    profile.model === "claude-opus-5-6"
  );
}

export type GenerationFailure = {
  code: string;
  schemaIssues?: { path: string; code: string }[];
  validationIssue?: string;
  httpStatus?: number;
  finishReason?: "length" | "stop" | "content_filter" | "tool_calls" | "other";
  outputLimit?: number;
  usage?: { inputTokens: number; outputTokens: number } | null;
};

export type Studio = {
  revision: number;
  turns: {
    action?: Command["action"];
    answer: string;
    at: string;
    previous?: Brief;
  }[];
  previousRequirements?: Candidate["blueprint"]["requirements"];
  brief?: Brief;
  blueprint?: Candidate["blueprint"];
  implementation?: Candidate["implementation"];
  review?: z.infer<typeof review>;
  repairs: number;
  feedback?: string;
  pending?: Step;
  planningDraft?: {
    step: PlanningStep;
    next: number;
    fields: Record<string, unknown>;
  };
  events: {
    revision: number;
    step: Step;
    model: string;
    provider: string;
    instructions: string;
    at: string;
    valid: boolean;
    inputRevision?: number;
    failure?: GenerationFailure;
    section?: PlanningSection;
    result?: z.infer<(typeof steps)[Step]>;
  }[];
};
export const command = z
  .object({
    revision: z.number().int().nonnegative(),
    providerId: z.uuid(),
    allowCredits: z.boolean().default(false),
    action: z.enum([
      "start",
      "answer",
      "delegate",
      "finish",
      "prepare",
      "continue",
      "repair",
    ]),
    answer: z.string().trim().default(""),
  })
  .strict();
export type Command = z.infer<typeof command>;
