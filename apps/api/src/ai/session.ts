import { drizzle } from "drizzle-orm/d1";
import { and, eq, isNull, isNotNull, lte, or, ne } from "drizzle-orm";
import {
  aiIdeaSchema, discoverySchema, structuredPlanSchema, generationMetricsSchema, validateStructuredPlan,
  type AiIdea, type Discovery, type StructuredPlan, type GenerationMetrics,
} from "@masterpilot/contracts";
import { aiSessions } from "../db/schema.ts";
import { buildRequest, neuronsForUsage, reservationEstimate, ProviderError, type AiProvider } from "./providers.ts";
import { reserveQuota, settleQuota, type QuotaIdentity } from "./quota.ts";
import { z } from "zod";

export type Session = {
  id: string;
  idea: AiIdea;
  status: "ready" | "running" | "paused" | "complete";
  discovery: Discovery | null;
  plan: StructuredPlan | null;
  metrics: GenerationMetrics[];
  lastError: string | null;
};

const statusSchema = z.enum(["ready", "running", "paused", "complete"]);

function decode(row: typeof aiSessions.$inferSelect): Session {
  return {
    id: row.id,
    idea: aiIdeaSchema.parse({idea: row.idea, context: row.context, locale: row.locale}),
    status: statusSchema.parse(row.status),
    discovery: row.discoveryJson ? discoverySchema.parse(JSON.parse(row.discoveryJson)) : null,
    plan: row.planJson ? structuredPlanSchema.parse(JSON.parse(row.planJson)) : null,
    metrics: z.array(generationMetricsSchema).parse(JSON.parse(row.metricsJson)),
    lastError: row.lastError,
  };
}

export async function createSession(binding: D1Database, ownerId: string, input: AiIdea): Promise<Session> {
  if (!ownerId) throw new Error("Missing session owner");
  const idea = aiIdeaSchema.parse(input);
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  await drizzle(binding).insert(aiSessions).values({
    id, ownerId, ...idea, status: "ready", createdAt: now, updatedAt: now,
  });
  return getSession(binding, id, ownerId);
}

export async function getSession(binding: D1Database, id: string, ownerId: string): Promise<Session> {
  const [row] = await drizzle(binding).select().from(aiSessions).where(and(eq(aiSessions.id, id), eq(aiSessions.ownerId, ownerId))).limit(1);
  if (!row) throw new Error("Session not found");
  return decode(row);
}

const LEASE_MS = 180_000;

export async function advanceSession(binding: D1Database, identity: QuotaIdentity, id: string, provider: AiProvider): Promise<Session> {
  const current = await getSession(binding, id, identity.ownerId);
  if (current.status === "complete") return current;
  const db = drizzle(binding);
  const stage = current.discovery ? "plan" : "discovery";
  const request = buildRequest(stage, current.idea, current.discovery ?? undefined);
  const attempt = crypto.randomUUID();
  const now = new Date();
  const ownerCondition = and(eq(aiSessions.id, id), eq(aiSessions.ownerId, identity.ownerId));
  const claim = await db.update(aiSessions).set({
    status: "running", attemptId: attempt, leaseUntil: now.getTime() + LEASE_MS,
    lastError: null, updatedAt: now.toISOString(),
  }).where(and(ownerCondition, isNull(aiSessions.planJson),
    stage === "discovery" ? isNull(aiSessions.discoveryJson) : isNotNull(aiSessions.discoveryJson),
    or(ne(aiSessions.status, "running"), lte(aiSessions.leaseUntil, now.getTime())))).returning({id: aiSessions.id});
  if (!claim.length) return getSession(binding, id, identity.ownerId);

  let reserved = false;
  let estimate: number | null = null;
  let metrics: GenerationMetrics | null = null;
  const ownsAttempt = and(ownerCondition, eq(aiSessions.attemptId, attempt));
  try {
    if (provider.name === "workers-ai") {
      reserved = await reserveQuota(binding, identity, attempt, reservationEstimate(request), now);
      if (!reserved) throw new ProviderError("quota_exhausted");
    }
    const started = Date.now();
    const response = await provider.generate(request);
    estimate = provider.name === "workers-ai" && response.usage ? neuronsForUsage(response.usage) : null;
    metrics = generationMetricsSchema.parse({
      provider: provider.name, model: provider.model,
      latencyMs: Date.now() - started, usage: response.usage, neuronsEstimate: estimate,
    });
    let changes: Partial<typeof aiSessions.$inferInsert>;
    if (stage === "discovery") {
      const discovery = discoverySchema.parse(response.output);
      if (new Set(discovery.requirements.map(r => r.id)).size !== discovery.requirements.length) throw new ProviderError("invalid_response");
      changes = {discoveryJson: JSON.stringify(discovery), status: "ready"};
    } else {
      const plan = structuredPlanSchema.parse(response.output);
      validateStructuredPlan(current.discovery!, plan);
      changes = {planJson: JSON.stringify(plan), status: "complete"};
    }
    if (reserved) await settleQuota(binding, attempt, estimate, true);
    await db.update(aiSessions).set({...changes, metricsJson: JSON.stringify([...current.metrics, metrics]),
      attemptId: null, leaseUntil: 0, lastError: null, updatedAt: new Date().toISOString(),
    }).where(ownsAttempt);
  } catch (error) {
    if (reserved) await settleQuota(binding, attempt, estimate, false);
    await db.update(aiSessions).set({
      status: "paused", lastError: error instanceof ProviderError ? error.code : "invalid_response",
      metricsJson: JSON.stringify(metrics ? [...current.metrics, metrics] : current.metrics),
      attemptId: null, leaseUntil: 0, updatedAt: new Date().toISOString(),
    }).where(ownsAttempt);
  }
  return getSession(binding, id, identity.ownerId);
}
