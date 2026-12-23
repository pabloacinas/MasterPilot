import { z } from "zod";

export const healthSchema = z.object({
  service: z.literal("masterpilot-api"),
  status: z.enum(["ok", "unavailable"]),
  database: z.enum(["available", "unavailable"]),
});
export type HealthResponse = z.infer<typeof healthSchema>;

export const apiErrorSchema = z.object({
  error: z.object({ code: z.string().min(1), message: z.string().min(1) }),
});
export type ApiError = z.infer<typeof apiErrorSchema>;

export const localeSchema = z.enum(["es", "en"]);
export type Locale = z.infer<typeof localeSchema>;

// Keep provider-specific payloads and secrets out of shared contracts.
export const measurementSourceSchema = z.enum(["measured", "declared", "estimated", "unknown"]);
export type MeasurementSource = z.infer<typeof measurementSourceSchema>;
export const measurementSchema = z.discriminatedUnion("source", [
  z.object({ source: z.literal("unknown"), value: z.null() }),
  z.object({ source: z.enum(["measured", "declared", "estimated"]), value: z.number().finite().nonnegative() }),
]);
export type Measurement = z.infer<typeof measurementSchema>;
export * from "./ai.ts";
export * from "./settings.ts";
export * from "./studio.ts";
