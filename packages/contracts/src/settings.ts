import { z } from "zod";

export const providerKindSchema = z.enum([
  "gemini",
  "openai-compatible",
  "anthropic",
]);
export type ProviderKind = z.infer<typeof providerKindSchema>;
export const billingSchema = z.enum(["free", "credits"]);

const endpointSchema = z
  .url()
  .transform((value) => value.replace(/\/+$/, ""))
  .refine((value) => {
    const url = new URL(value);
    return (
      !url.username &&
      !url.password &&
      !url.hash &&
      !url.search &&
      (url.protocol === "https:" ||
        (url.protocol === "http:" &&
          ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)))
    );
  }, "Use HTTPS or a local HTTP endpoint, without credentials or URL parameters.");

export const providerInputSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(1).max(80),
  kind: providerKindSchema,
  baseUrl: endpointSchema,
  model: z
    .string()
    .trim()
    .min(1)
    .max(160)
    .regex(/^[A-Za-z0-9._:/~+-]+$/),
  billing: billingSchema,
  apiKey: z.string().trim().min(1).max(4096).optional(),
});
export type ProviderInput = z.infer<typeof providerInputSchema>;

export const providerProfileSchema = providerInputSchema
  .omit({ apiKey: true })
  .extend({
    id: z.uuid(),
    configured: z.boolean(),
    selected: z.boolean(),
  });
export type ProviderProfile = z.infer<typeof providerProfileSchema>;

export const githubStatusSchema = z.object({
  connected: z.boolean(),
  login: z.string().nullable(),
  mode: z.enum(["cli", "token"]).nullable(),
});
export type GithubStatus = z.infer<typeof githubStatusSchema>;

const allowedFile =
  /^(README|SPEC|ARCHITECTURE|PLAN|TASKS|AGENTS|TESTING|DESIGN|DATABASE|API|PROMPT)\.md$|^masterpilot\.json$|^\.masterpilot\/[A-Za-z0-9._-]+\.json$/;
export const githubExportSchema = z.object({
  requestId: z.uuid(),
  name: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/),
  confirmedPrivate: z.literal(true),
  files: z
    .record(z.string().regex(allowedFile), z.string().max(120000))
    .refine((files) => {
      const entries = Object.entries(files);
      return (
        entries.length > 0 &&
        entries.length <= 20 &&
        entries.some(([name]) => name === "AGENTS.md")
      );
    }),
});
export type GithubExport = z.infer<typeof githubExportSchema>;
