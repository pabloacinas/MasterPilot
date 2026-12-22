import { Hono } from "hono";
import { z } from "zod";
import { aiIdeaSchema } from "@masterpilot/contracts";
import { createSession, getSession, advanceSession } from "./ai/session.ts";
import { mockProvider, workersBindingProvider, openRouterProvider, ProviderError } from "./ai/providers.ts";

// This is the entry point of the localhost-only Sprint 1 lab. Production uses index.ts.
type LabBindings = {
  DB: D1Database;
  AI?: { run(model: string, request: Record<string, unknown>): Promise<unknown> };
  AI_LAB_TOKEN?: string;
  AI_LAB_PROVIDER?: "mock" | "workers-ai" | "openrouter";
  AI_FREE_PLAN_CONFIRMED?: string;
  OPENROUTER_API_KEY?: string;
  OPENROUTER_MODEL?: string;
  OPENROUTER_OWN_CREDITS_CONFIRMED?: string;
};

const lab = new Hono<{ Bindings: LabBindings }>();
const identity = {ownerId: "sprint1-lab-admin", tier: "admin"} as const;

lab.use("*", async (c, next) => {
  const local = ["127.0.0.1", "localhost"].includes(new URL(c.req.url).hostname);
  const supplied = c.req.header("Authorization");
  if (!local || !c.env.AI_LAB_TOKEN || c.env.AI_LAB_TOKEN.length < 32 || supplied !== "Bearer " + c.env.AI_LAB_TOKEN) {
    return c.json({error: "authorization_required"}, 403);
  }
  c.header("Cache-Control", "no-store");
  await next();
});

function selectProvider(env: LabBindings) {
  if (env.AI_LAB_PROVIDER === "mock") return mockProvider();
  if (env.AI_LAB_PROVIDER === "workers-ai") {
    if (!env.AI || env.AI_FREE_PLAN_CONFIRMED !== "true") throw new ProviderError("authorization_required");
    return workersBindingProvider(env.AI);
  }
  if (env.AI_LAB_PROVIDER === "openrouter") {
    return openRouterProvider(env.OPENROUTER_API_KEY ?? "", env.OPENROUTER_MODEL ?? "", env.OPENROUTER_OWN_CREDITS_CONFIRMED === "true");
  }
  throw new ProviderError("authorization_required");
}

lab.post("/session", async c => {
  const parsed = aiIdeaSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({error: "invalid_input"}, 400);
  return c.json(await createSession(c.env.DB, identity.ownerId, parsed.data), 201);
});

lab.get("/session/:id", async c => {
  const id = z.uuid().parse(c.req.param("id"));
  return c.json(await getSession(c.env.DB, id, identity.ownerId));
});

lab.post("/session/:id/advance", async c => {
  const id = z.uuid().parse(c.req.param("id"));
  return c.json(await advanceSession(c.env.DB, identity, id, selectProvider(c.env)));
});

lab.onError((error, c) => {
  if (error instanceof ProviderError) return c.json({error: error.code}, 403);
  if (error instanceof z.ZodError) return c.json({error: "invalid_input"}, 400);
  return c.json({error: "lab_request_failed"}, 400);
});

export default lab;
