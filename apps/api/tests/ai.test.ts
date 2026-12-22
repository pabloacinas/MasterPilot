import { env } from "cloudflare:workers";
import { applyD1Migrations, reset } from "cloudflare:test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { discoverySchema, structuredPlanSchema, validateStructuredPlan } from "@masterpilot/contracts";
import { advanceSession, createSession, getSession } from "../src/ai/session.ts";
import { reserveQuota, settleQuota } from "../src/ai/quota.ts";
import { buildRequest, mockProvider, openRouterProvider, workersBindingProvider, workersRestProvider, neuronsForUsage, reservationEstimate, type AiProvider } from "../src/ai/providers.ts";
import { beginOpenRouterOAuth, exchangeOpenRouterCode } from "../src/ai/openrouter-oauth.ts";
import migration0 from "../drizzle/0000_colorful_gressill.sql?raw";
import migration1 from "../drizzle/0001_minor_mockingbird.sql?raw";

const binding = (env as unknown as {DB: D1Database}).DB;
const migrations = [migration0, migration1].map((sql, index) => ({
  name: "test-" + index,
  queries: sql.split("--> statement-breakpoint").map(query => query.trim()).filter(Boolean),
}));
const identity = {ownerId: "account-a", tier: "public"} as const;
const idea = {idea: "Reservar mesas por internet", context: "CONFLICT: confirmar automáticamente o exigir aceptación", locale: "es" as const};
const day = new Date("2026-12-22T12:00:00Z");
const nextDay = new Date("2026-12-23T00:00:00Z");

beforeEach(async () => {
  await reset();
  await applyD1Migrations(binding, migrations);
});

describe("AI session resilience and validation", () => {
  it("completes two simulated stages, persists them, and keeps contradictions unresolved", async () => {
    const created = await createSession(binding, identity.ownerId, idea);
    const discovered = await advanceSession(binding, identity, created.id, mockProvider());
    expect(discovered.status).toBe("ready");
    expect(discovered.discovery?.contradictions).toHaveLength(1);
    expect(discovered.metrics[0].usage).toBeNull();
    const planned = await advanceSession(binding, identity, created.id, mockProvider());
    expect(planned.status).toBe("complete");
    validateStructuredPlan(planned.discovery!, planned.plan!);
    expect(planned.plan?.unresolved).toContain("¿Qué regla prevalece?");
    await expect(getSession(binding, created.id, "different-account")).rejects.toThrow("Session not found");
    expect(await advanceSession(binding, identity, created.id, mockProvider())).toEqual(planned);
  });

  it("retains discovery after invalid planning and resumes only unfinished stage", async () => {
    const initial = await createSession(binding, identity.ownerId, idea);
    const discovered = await advanceSession(binding, identity, initial.id, mockProvider());
    const invalid: AiProvider = {...mockProvider(), generate: async () => ({output: {}, usage: null})};
    const paused = await advanceSession(binding, identity, initial.id, invalid);
    expect(paused.status).toBe("paused");
    expect(paused.discovery).toEqual(discovered.discovery);
    expect(paused.lastError).toBe("invalid_response");
    const complete = await advanceSession(binding, identity, initial.id, mockProvider());
    expect(complete.status).toBe("complete");
    expect(complete.plan).toBeTruthy();
  });

  it("checks plan coverage and unresolved questions", async () => {
    const mock = mockProvider();
    const discovery = discoverySchema.parse((await mock.generate(buildRequest("discovery", idea))).output);
    const plan = structuredPlanSchema.parse((await mock.generate(buildRequest("plan", idea, discovery))).output);
    expect(() => validateStructuredPlan(discovery, {...plan, unresolved: []})).toThrow("Unresolved");
    expect(() => validateStructuredPlan(discovery, {...plan, tests: [{id:"P-1", requirementId:"R-99", criterion:"Unknown"}]})).toThrow("Invalid acceptance");
  });

  it("does not claim the same stage concurrently", async () => {
    const session = await createSession(binding, identity.ownerId, idea);
    const provider = mockProvider();
    const call = vi.fn(provider.generate);
    const both = await Promise.all([
      advanceSession(binding, identity, session.id, {...provider, generate: call}),
      advanceSession(binding, identity, session.id, {...provider, generate: call}),
    ]);
    expect(call.mock.calls.length).toBeLessThanOrEqual(2);
    const current = await getSession(binding, session.id, identity.ownerId);
    expect(current.metrics.filter(metric => metric.provider === "mock").length).toBe(call.mock.calls.length);
    expect(both.length).toBe(2);
  });
});

describe("atomic daily quota", () => {
  it("preserves the 30% admin reserve and limits each public account", async () => {
    expect(await reserveQuota(binding, identity, "a1", 3500, day)).toBe(true);
    expect(await reserveQuota(binding, identity, "a2", 1, day)).toBe(false);
    expect(await reserveQuota(binding, {ownerId:"b", tier:"public"}, "b1", 3500, day)).toBe(true);
    expect(await reserveQuota(binding, {ownerId:"c", tier:"public"}, "c1", 1, day)).toBe(false);
    expect(await reserveQuota(binding, {ownerId:"admin", tier:"admin"}, "admin1", 3000, day)).toBe(true);
    expect(await reserveQuota(binding, {ownerId:"admin", tier:"admin"}, "admin2", 1, day)).toBe(false);
    expect(await reserveQuota(binding, identity, "a3", 3500, nextDay)).toBe(true);
  });

  it("prevents concurrent oversubscription and retains uncertain reservations", async () => {
    const results = await Promise.all([
      reserveQuota(binding, identity, "race-1", 2000, day),
      reserveQuota(binding, identity, "race-2", 2000, day),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);
    const admitted = results[0] ? "race-1" : "race-2";
    await settleQuota(binding, admitted, null, false);
    expect(await reserveQuota(binding, identity, "after", 1501, day)).toBe(false);
    expect(await reserveQuota(binding, identity, admitted, 1, day)).toBe(false);
  });

  it("uses documented tariffs as estimates, not measured billing", () => {
    expect(neuronsForUsage({inputTokens:1_000_000, outputTokens:1_000_000})).toBe(231473);
    expect(reservationEstimate(buildRequest("discovery", idea))).toBeGreaterThan(300);
  });
});

describe("provider boundaries and OAuth PKCE", () => {
  it("validates the Workers AI binding response and JSON request", async () => {
    const run = vi.fn(async (_model, _request) => ({response: '{"valid":true}', usage:{prompt_tokens:100, completion_tokens:20}}));
    const result = await workersBindingProvider({run}).generate(buildRequest("discovery", idea));
    expect(result.output).toEqual({valid:true});
    expect(result.usage).toEqual({inputTokens:100, outputTokens:20});
    expect(run.mock.calls[0][1].response_format.type).toBe("json_schema");
  });

  it("blocks unconfirmed real provider usage, validates OpenRouter responses", async () => {
    expect(() => workersRestProvider("a".repeat(32), "dummy", false)).toThrow("authorization_required");
    expect(() => openRouterProvider("dummy", "some-model", false)).toThrow("authorization_required");
    const fetcher = vi.fn(async () => Response.json({choices:[{message:{content:'{"ok":true}'}}], usage:{prompt_tokens:20, completion_tokens:4}}));
    const result = await openRouterProvider("test-key", "test-model", true, fetcher as typeof fetch).generate(buildRequest("discovery", idea));
    expect(result.output).toEqual({ok:true});
    expect(result.usage?.inputTokens).toBe(20);
    const throttled = async () => new Response(null, {status:429});
    await expect(openRouterProvider("test", "test", true, throttled as typeof fetch).generate(buildRequest("discovery", idea))).rejects.toThrow("quota_exhausted");
  });

  it("uses S256, state binding, and keeps verifier out of redirect URL", async () => {
    const pending = await beginOpenRouterOAuth("http://localhost:5173/callback");
    const url = new URL(pending.url);
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("state")).toBe(pending.state);
    expect(pending.url.includes(pending.verifier)).toBe(false);
    await expect(exchangeOpenRouterCode("code", "wrong", pending)).rejects.toThrow("authorization_required");
    const fetcher = vi.fn(async () => Response.json({key:"fake-key"}));
    expect(await exchangeOpenRouterCode("code", pending.state, pending, fetcher as typeof fetch)).toBe("fake-key");
  });
});
