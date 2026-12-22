import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  discoverySchema,
  structuredPlanSchema,
  validateStructuredPlan,
} from "@masterpilot/contracts";
import { openDatabase } from "../src/db/local.ts";
import {
  advanceSession,
  approveSession,
  archiveSession,
  clarifySession,
  createSession,
  deleteSession,
  duplicateSession,
  getApprovedSnapshot,
  getSession,
  listSessions,
  renameSession,
} from "../src/ai/session.ts";
import { approvedDocuments } from "../src/ai/export.ts";
import {
  buildRequest,
  configurableProvider,
  mockProvider,
  type AiProvider,
} from "../src/ai/providers.ts";

let database: ReturnType<typeof openDatabase>;
const owner = "local";
const idea = {
  idea: "Reservar mesas por internet",
  context: "CONFLICT: confirmar automáticamente o exigir aceptación",
  locale: "es" as const,
};
beforeEach(() => {
  database = openDatabase("", true);
});
afterEach(() => database.close());

describe("structured AI sessions", () => {
  it("preserves clarifications separately from the original context and sends the previous discovery", async () => {
    const initial = await createSession(database.db, owner, {
      ...idea,
      context: "a".repeat(8000),
    });
    const previous = await advanceSession(
      database.db,
      owner,
      initial.id,
      mockProvider(),
    );
    const revised = await clarifySession(
      database.db,
      owner,
      initial.id,
      "Use explicit acceptance.",
    );
    expect(revised.idea.context).toBe(initial.idea.context);
    expect(revised.clarifications[0].previousDiscovery).toEqual(
      previous.discovery,
    );
    let requestBody = "";
    const provider: AiProvider = {
      ...mockProvider(),
      generate: async (request) => {
        requestBody = request.messages[1].content;
        return mockProvider().generate(request);
      },
    };
    await advanceSession(database.db, owner, initial.id, provider);
    const sent = JSON.parse(requestBody);
    expect(sent.context).toBe(initial.idea.context);
    expect(sent.clarificationHistory[0].answer).toBe(
      "Use explicit acceptance.",
    );
    expect(sent.previousDiscovery).toEqual(previous.discovery);
  });
  it("pauses contradictions until an explicit clarification, then produces a traced plan", async () => {
    const initial = await createSession(database.db, owner, idea);
    const discovered = await advanceSession(
      database.db,
      owner,
      initial.id,
      mockProvider(),
    );
    expect(discovered.status).toBe("paused");
    expect(discovered.discovery?.contradictions).toHaveLength(1);
    expect(discovered.lastError).toBe("clarification_required");
    expect(
      (await advanceSession(database.db, owner, initial.id, mockProvider()))
        .plan,
    ).toBeNull();
    await clarifySession(
      database.db,
      owner,
      initial.id,
      "Solo confirmar tras aceptación expresa.",
    );
    const resolved = await advanceSession(
      database.db,
      owner,
      initial.id,
      mockProvider(),
    );
    expect(resolved.discovery?.contradictions).toHaveLength(0);
    expect(resolved.clarifications).toHaveLength(1);
    const planned = await advanceSession(
      database.db,
      owner,
      initial.id,
      mockProvider(),
    );
    expect(planned.status).toBe("complete");
    validateStructuredPlan(planned.discovery!, planned.plan!);
    expect(planned.metrics[0].usage).toBeNull();
    await expect(getSession(database.db, initial.id, "other")).rejects.toThrow(
      "Session not found",
    );
  });

  it("protects the approved snapshot and exports one coherent package", async () => {
    const initial = await createSession(
      database.db,
      owner,
      { ...idea, context: "No expenses" },
      "synthetic",
    );
    const mock = mockProvider();
    const resolved: AiProvider = {
      ...mock,
      generate: async (request) => {
        const result = await mock.generate(request);
        return request.stage === "discovery"
          ? {
              ...result,
              output: {
                ...discoverySchema.parse(result.output),
                questions: [],
              },
            }
          : result;
      },
    };
    await advanceSession(database.db, owner, initial.id, resolved);
    await expect(
      approveSession(database.db, owner, initial.id),
    ).rejects.toThrow("unresolved_decisions");
    await advanceSession(database.db, owner, initial.id, resolved);
    const approved = await approveSession(database.db, owner, initial.id);
    expect(approved.approvedSnapshotId).toBeTruthy();
    expect(
      (await approveSession(database.db, owner, initial.id)).approvedSnapshotId,
    ).toBe(approved.approvedSnapshotId);
    const files = approvedDocuments(
      await getApprovedSnapshot(database.db, owner, initial.id),
    );
    expect(Object.keys(files)).toHaveLength(9);
    expect(files["PROMPT.md"]).toContain(files["SPEC.md"]);
    expect(JSON.parse(files[".masterpilot/plan.json"]).snapshotId).toBe(
      approved.approvedSnapshotId,
    );
    expect(files["SPEC.md"]).not.toContain("No expenses");
    await renameSession(database.db, owner, initial.id, "Renamed");
    expect(
      approvedDocuments(
        await getApprovedSnapshot(database.db, owner, initial.id),
      ),
    ).toEqual(files);
    await archiveSession(database.db, owner, initial.id, true);
    await expect(
      approveSession(database.db, owner, initial.id),
    ).rejects.toThrow("session_archived");
    await archiveSession(database.db, owner, initial.id, false);
    const copy = await duplicateSession(database.db, owner, initial.id);
    expect(copy.experimentKind).toBe("synthetic");
    expect(copy.approvedSnapshotId).toBeNull();
    await deleteSession(database.db, owner, copy.id);
    expect(
      listSessions(database.db, owner).map((session) => session.id),
    ).toEqual([initial.id]);
  });

  it("resumes unfinished work after an invalid response", async () => {
    const initial = await createSession(database.db, owner, {
      ...idea,
      context: "No gastos",
    });
    const discovered = await advanceSession(
      database.db,
      owner,
      initial.id,
      mockProvider(),
    );
    const invalid: AiProvider = {
      ...mockProvider(),
      generate: async () => ({ output: {}, usage: null }),
    };
    const paused = await advanceSession(
      database.db,
      owner,
      initial.id,
      invalid,
    );
    expect(paused.status).toBe("paused");
    expect(paused.discovery).toEqual(discovered.discovery);
    const completed = await advanceSession(
      database.db,
      owner,
      initial.id,
      mockProvider(),
    );
    expect(completed.status).toBe("complete");
    expect(completed.plan).toBeTruthy();
  });

  it("rejects orphaned tests and omitted open questions", async () => {
    const mock = mockProvider();
    const discovery = discoverySchema.parse(
      (await mock.generate(buildRequest("discovery", idea))).output,
    );
    const plan = structuredPlanSchema.parse(
      (await mock.generate(buildRequest("plan", idea, discovery))).output,
    );
    expect(() =>
      validateStructuredPlan(discovery, { ...plan, unresolved: [] }),
    ).toThrow("Unresolved");
    expect(() =>
      validateStructuredPlan(discovery, {
        ...plan,
        tests: [{ id: "P-1", requirementId: "R-99", criterion: "Unknown" }],
      }),
    ).toThrow("Invalid acceptance");
  });
});

describe("configurable AI provider dispatch", () => {
  const config = {
    kind: "gemini" as const,
    model: "gemini-3.5-flash-lite",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    billing: "free" as const,
  };
  it("uses Gemini header rather than exposing the key in URL", async () => {
    const fetcher = vi.fn(async () =>
      Response.json({
        candidates: [{ content: { parts: [{ text: '{"valid":true}' }] } }],
        usageMetadata: { promptTokenCount: 2, candidatesTokenCount: 4 },
      }),
    );
    const result = await configurableProvider(
      config,
      "fake",
      false,
      fetcher as unknown as typeof fetch,
    ).generate(buildRequest("discovery", idea));
    expect(result.output).toEqual({ valid: true });
    expect(result.usage).toEqual({ inputTokens: 2, outputTokens: 4 });
    const [url, init] = fetcher.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).not.toContain("fake");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe(
      "fake",
    );
  });
  it("supports OpenAI-shaped gateways and preserves a quota error", async () => {
    const paid = {
      kind: "openai-compatible" as const,
      model: "demo",
      baseUrl: "https://api.apimart.ai/v1",
      billing: "credits" as const,
    };
    expect(() => configurableProvider(paid, "fake", false)).toThrow(
      "authorization_required",
    );
    const throttled = async () => new Response(null, { status: 429 });
    await expect(
      configurableProvider(
        paid,
        "fake",
        true,
        throttled as typeof fetch,
      ).generate(buildRequest("discovery", idea)),
    ).rejects.toThrow("quota_exhausted");
  });
});
