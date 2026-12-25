import { it, expect, afterEach } from "vitest";
import { openDatabase } from "../src/db/local.ts";
import {
  createSession,
  getSession,
  duplicateSession,
} from "../src/ai/session.ts";
import { preview, readFiles, runStudio, signOff } from "../src/ai/studio.ts";
import {
  configurableProvider,
  ProviderError,
  type AiProvider,
} from "../src/ai/providers.ts";
import { createApp } from "../src/index.ts";
import { Vault } from "../src/vault.ts";
import { randomBytes } from "node:crypto";
import type { Command } from "@masterpilot/contracts";

const setup = async (idea = "Reserva de mesas") => {
  const database = openDatabase("", true);
  afterEachCleanup.push(database.close);
  const db = database.db;
  const owner = "local-researcher";
  const session = await createSession(db, owner, {
    idea,
    locale: "es",
    context: "private-note",
  });
  const id = session.id;
  const provider: AiProvider = {
    name: "mock",
    model: "sim",
    generate: async (request) => {
      const data = JSON.parse(request.messages[1].content);
      const replies = {
        interview: {
          summary: "Reserva",
          goal: "Evitar duplicados",
          audience: "Clientes",
          constraints: [],
          excluded: ["Pagos"],
          example: "Reservar a las ocho",
          decisions: [],
          sketch: [],
          question: data.corrections.length
            ? null
            : {
                prompt: "¿Se admite lista de espera?",
                options: [
                  { label: "Sí", effect: "Avisar" },
                  { label: "No", effect: "Rechazar" },
                ],
                recommended: 0,
                reason: "Cubrir bajas",
              },
        },
        blueprint: {
          requirements: [
            {
              id: "R-01",
              mandatory: true,
              description: "Una reserva por mesa y hora",
              source: "cliente",
              component: "Agenda",
              scenario:
                "Al pedir la misma hora dos veces se rechaza la segunda reserva.",
            },
          ],
          architecture: [
            { component: "Agenda", rationale: "Evitar reservas dobles" },
          ],
          design: "Agenda horaria",
          setup: "npm start",
          security: "Local",
          database: "UNIQUE(mesa,hora)",
          api: null,
        },
        implementation: {
          tasks: [
            {
              id: "T-01",
              description: "Crear índice único",
              requirementIds: ["R-01"],
              dependsOn: [],
            },
          ],
          tests: [
            {
              id: "P-01",
              requirementId: "R-01",
              criterion: "Dos intentos simultáneos producen una reserva",
            },
          ],
          milestones: [
            {
              outcome: "Reserva",
              demo: "Intentar reservar dos veces",
              taskIds: ["T-01"],
            },
          ],
          instructions: "Ejecutar pruebas de concurrencia",
        },
        review: { assessment: "Revisado", findings: [] },
      };
      return {
        output: replies[request.stage as keyof typeof replies],
        usage: null,
      };
    },
  };
  const turn = (
    revision: number,
    action: Command["action"],
    answer = "",
    p = provider,
  ) =>
    runStudio(
      db,
      owner,
      id,
      {
        revision,
        action,
        answer,
        providerId: crypto.randomUUID(),
        allowCredits: false,
      },
      p,
    );
  return { db, owner, id, turn, provider };
};

it("requests structured Gemini review and distinguishes a truncated response", async () => {
  const schema = {
    type: "object",
    properties: { findings: { type: "array" } },
  };
  const request = {
    stage: "review",
    schema,
    idea: { idea: "Reserva", context: "", locale: "es" },
    messages: [
      { role: "system", content: "Review" },
      { role: "user", content: "{}" },
    ],
  } satisfies Parameters<AiProvider["generate"]>[0];
  const provider = configurableProvider(
    {
      kind: "gemini",
      baseUrl: "https://generativelanguage.googleapis.com/v1beta",
      model: "gemini-4-helium",
      billing: "free",
    },
    "fake",
    false,
    async (_url, init) => {
      const config = JSON.parse(String(init?.body)).generationConfig;
      expect(config.responseJsonSchema).toEqual(schema);
      expect(config).not.toHaveProperty("thinkingConfig");
      expect(config).not.toHaveProperty("maxOutputTokens");
      expect(init?.signal).toBeUndefined();
      return Response.json({
        candidates: [{ finishReason: "MAX_TOKENS" }],
        usageMetadata: { promptTokenCount: 100, thoughtsTokenCount: 5000 },
      });
    },
  );
  await expect(provider.generate(request)).rejects.toMatchObject({
    code: "provider_output_truncated",
    diagnostic: {
      finishReason: "length",
      usage: { inputTokens: 100, outputTokens: 5000 },
    },
  });
});

it("uses the provider's metadata when native Claude requires max_tokens", async () => {
  const methods: string[] = [];
  const provider = configurableProvider(
    {
      kind: "anthropic",
      baseUrl: "https://api.anthropic.com/v1",
      model: "claude-sonnet-5-6",
      billing: "credits",
    },
    "fake",
    true,
    async (_url, init) => {
      methods.push(String(init?.method));
      if (init?.method === "GET") return Response.json({ max_tokens: 64000 });
      expect(JSON.parse(String(init?.body)).max_tokens).toBe(64000);
      expect(init?.signal).toBeUndefined();
      return Response.json({
        stop_reason: "end_turn",
        content: [
          { type: "text", text: '{"assessment":"Revisado","findings":[]}' },
        ],
      });
    },
  );
  await expect(
    provider.generate({
      stage: "review",
      schema: {},
      idea: { idea: "Reserva", context: "", locale: "es" },
      messages: [
        { role: "system", content: "Review" },
        { role: "user", content: "{}" },
      ],
    }),
  ).resolves.toMatchObject({ output: { findings: [] } });
  expect(methods).toEqual(["GET", "POST"]);
});
const afterEachCleanup: (() => void)[] = [];
afterEach(() => afterEachCleanup.splice(0).forEach((close) => close()));
it("requires a reviewed revision and invalidates previous files on correction", async () => {
  const { turn, db, id, owner } = await setup();
  await turn(0, "start");
  await expect(turn(0, "delegate")).rejects.toThrow("session_changed");
  await expect(turn(1, "prepare")).rejects.toThrow();
  await turn(1, "delegate");
  await turn(2, "prepare");
  await turn(3, "continue");
  await expect(signOff(db, owner, id, 4)).rejects.toThrow();
  const reviewed = await turn(4, "continue");
  const files = preview(reviewed, 5);
  expect(files["PROMPT.md"]).toContain("UNIQUE(mesa,hora)");
  expect(JSON.stringify(files)).not.toContain("private-note");
  const snapshot = (await signOff(db, owner, id, 5)).approvedSnapshotId!;
  expect(readFiles(db, owner, id, snapshot)).toEqual(files);
  const copy = await duplicateSession(db, owner, id);
  expect(copy.studio?.brief).toEqual(reviewed.studio?.brief);
  expect(copy.approvedSnapshotId).toBeNull();
  expect(() => readFiles(db, owner, copy.id, snapshot)).toThrow();
  await turn(5, "answer", "Admitir lista de espera");
  expect(() => readFiles(db, owner, id, snapshot)).toThrow();
  await expect(signOff(db, owner, id, 5)).rejects.toThrow();
});
it("blocks semantic defects, retries interrupted stages and rejects browser-supplied files", async () => {
  const { turn, db, id, owner, provider } = await setup();
  const invalid = {
    ...provider,
    generate: async () => ({ output: {}, usage: null }),
  };
  expect((await turn(0, "start", "", invalid)).lastError).toBe(
    "provider_schema_mismatch",
  );
  await turn(1, "continue");
  await turn(2, "finish");
  await turn(3, "prepare");
  await turn(4, "continue");
  const finding = {
    severity: "blocker",
    location: "SPEC",
    impact: "overbooking",
    fix: "clarify",
    evidence: "conflict",
  };
  const bad = {
    ...provider,
    generate: async () => ({
      output: { assessment: "conflict", findings: [finding] },
      usage: null,
    }),
  };
  await turn(5, "continue", "", bad);
  await expect(signOff(db, owner, id, 6)).rejects.toThrow();
  await turn(6, "repair");
  expect((await getSession(db, id, owner)).studio?.pending).toBe(
    "implementation",
  );
  const app = createApp(db, new Vault(randomBytes(32)));
  const response = await app.request("http://localhost/api/github/export", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sessionId: id,
      snapshot: crypto.randomUUID(),
      login: "test",
      requestId: crypto.randomUUID(),
      name: "demo",
      confirmedPrivate: true,
      files: { "AGENTS.md": "fake" },
    }),
  });
  expect(response.status).toBe(400);
  expect((await response.json()).error.code).toBe("invalid_input");
});

it("rejects a generic plan even when the reviewer overlooks gameplay", async () => {
  const { turn, db, id, owner } = await setup(
    "Supervivencia contra zombis por oleadas",
  );
  await turn(0, "start");
  await turn(1, "finish");
  await turn(2, "prepare");
  await turn(3, "continue");
  const result = await turn(4, "continue");
  expect(
    result.studio?.review?.findings.filter((f) => f.severity === "blocker"),
  ).toHaveLength(3);
  await expect(signOff(db, owner, id, 5)).rejects.toThrow();
});
it("preserves delegation after a failed interview request", async () => {
  const { turn, provider } = await setup();
  const brief = (await turn(0, "start")).studio!.brief!;
  const repeat = {
    ...provider,
    generate: async () => ({
      output: {
        ...brief,
        question: { ...brief.question, prompt: "¿Se admiten grupos?" },
      },
      usage: null,
    }),
  };
  expect((await turn(1, "finish", "", repeat)).lastError).toBe(
    "invalid_response",
  );
  expect((await turn(2, "continue", "", repeat)).lastError).toBe(
    "invalid_response",
  );
  const final = await turn(3, "continue");
  expect(final.studio?.turns).toHaveLength(1);
  expect(final.studio?.events.at(-1)?.result).toEqual(final.studio?.brief);
});

it("keeps unchanged work on a wording edit but still requires a new review", async () => {
  const { turn, provider, db, owner, id } = await setup();
  await turn(0, "start");
  const answer = await turn(1, "answer", "Mi prioridad es evitar esperas.");
  expect(answer.studio?.brief?.goal).toContain("evitar esperas");
  await turn(2, "prepare");
  await turn(3, "continue");
  const prior = await turn(4, "continue");
  const edit = {
    ...provider,
    generate: async () => ({
      output: {
        ...prior.studio!.brief,
        summary: "Reserva de mesa",
        updateFrom: "review",
      },
      usage: null,
    }),
  };
  const next = await turn(5, "answer", "Corrige el título", edit);
  expect(next.studio?.implementation).toEqual(prior.studio?.implementation);
  expect(next.studio?.review).toBeUndefined();
  await expect(signOff(db, owner, id, 6)).rejects.toThrow();
  const reviewed = await turn(6, "prepare");
  expect(reviewed.studio?.review).toBeDefined();
});

it("passes the recommendation shown to the client through delegation and review", async () => {
  const { turn, provider } = await setup();
  await turn(0, "start");
  const seen: string[] = [];
  const inspect: AiProvider = {
    ...provider,
    generate: async (request) => {
      const { corrections } = JSON.parse(request.messages[1].content);
      seen.push(corrections[0].delegatedRecommendation);
      return provider.generate(request);
    },
  };
  await turn(1, "delegate", "", inspect);
  await turn(2, "prepare", "", inspect);
  await turn(3, "continue", "", inspect);
  await turn(4, "continue", "", inspect);
  expect(seen).toEqual(["Sí", "Sí", "Sí", "Sí"]);
});

it("records an ApiMart truncation and resumes the same blueprint with the saved interview", async () => {
  const { turn, db, owner, id, provider } = await setup();
  await turn(0, "start");
  const interviewed = await turn(1, "finish");
  const config = {
    kind: "openai-compatible" as const,
    baseUrl: "https://api.apimart.ai/v1",
    model: "claude-opus-5-6",
    billing: "credits" as const,
  };
  const paused = await turn(2, "prepare", "", {
    name: "openai-compatible",
    model: config.model,
    generate: async () => {
      throw new ProviderError("provider_output_truncated", {
        finishReason: "length",
        usage: { inputTokens: 300, outputTokens: 8192 },
      });
    },
  });
  expect(paused.lastError).toBe("provider_output_truncated");
  const saved = await getSession(db, id, owner);
  expect(saved.studio?.pending).toBe("blueprint");
  expect(saved.studio?.events.at(-1)?.failure).toEqual({
    code: "provider_output_truncated",
    finishReason: "length",
    usage: { inputTokens: 300, outputTokens: 8192 },
  });
  expect(saved.studio?.turns).toEqual(interviewed.studio?.turns);
  const generatedFields: string[][] = [];
  let interrupted = false;
  let invalidHandoff = true;
  const recoveredProvider = configurableProvider(
    config,
    "fake-key",
    true,
    async (url, init) => {
      const payload = JSON.parse(String(init?.body));
      const native = url === "https://api.apimart.ai/v1/messages";
      const prompt = native ? payload.system : payload.messages[0].content;
      const schema = JSON.parse(prompt.slice(prompt.lastIndexOf("\n") + 1));
      const keys = Object.keys(schema.properties);
      generatedFields.push(keys);
      if (keys.includes("assessment")) {
        expect(url).toBe("https://api.apimart.ai/v1/chat/completions");
        expect(payload).not.toHaveProperty("max_tokens");
        return Response.json({
          choices: [
            {
              finish_reason: "stop",
              message: { content: '{"assessment":"Revisado","findings":[]}' },
            },
          ],
          usage: { prompt_tokens: 300, completion_tokens: 9000 },
        });
      }
      expect(native).toBe(true);
      expect(payload.max_tokens).toBe(128000);
      expect(payload.messages[0].role).toBe("user");
      if (keys.includes("requirements") && !interrupted) {
        interrupted = true;
        return Response.json({
          stop_reason: "max_tokens",
          content: [],
          usage: { input_tokens: 300, output_tokens: 8192 },
        });
      }
      const stage = keys.includes("assessment")
        ? "review"
        : keys.some((key) =>
              ["architecture", "requirements", "design"].includes(key),
            )
          ? "blueprint"
          : "implementation";
      const result = await provider.generate({
        stage,
        messages: [{ role: "system", content: prompt }, ...payload.messages],
      } as Parameters<AiProvider["generate"]>[0]);
      const fixture = result.output as Record<string, unknown>;
      if (keys.includes("tests")) {
        const tests = fixture.tests as {
          id: string;
          requirementId: string;
          criterion: string;
        }[];
        const [acceptance] = tests;
        acceptance.criterion +=
          " " + "Comprobar el resultado observable. ".repeat(35);
        tests.push({
          id: "P-99",
          requirementId: "R-99",
          criterion: "Referencia inventada.",
        });
      }
      const portion = Object.fromEntries(
        keys.map((key) => [key, fixture[key]]),
      );
      if (keys.includes("milestones") && invalidHandoff) {
        invalidHandoff = false;
        portion.milestones = [
          { outcome: "Reserva", demo: "Demostración", taskIds: ["T-99"] },
        ];
      }
      return Response.json({
        stop_reason: "end_turn",
        content: [
          { type: "thinking", thinking: "internal reasoning ignored" },
          { type: "text", text: JSON.stringify(portion) },
        ],
        usage: { input_tokens: 300, output_tokens: 9000 },
      });
    },
  );
  const firstSection = await turn(3, "continue", "", recoveredProvider);
  expect(firstSection.studio?.planningDraft?.next).toBe(1);
  expect(firstSection.studio?.blueprint).toBeUndefined();
  const cut = await turn(4, "continue", "", recoveredProvider);
  expect(cut.lastError).toBe("provider_output_truncated");
  expect(cut.studio?.events.at(-1)?.failure).toMatchObject({
    finishReason: "length",
    outputLimit: 128000,
  });
  expect(cut.studio?.planningDraft).toEqual(firstSection.studio?.planningDraft);

  let resumed = await getSession(db, id, owner);
  for (let revision = 5; revision <= 11; revision++) {
    resumed = await turn(revision, "continue", "", recoveredProvider);
    if (revision === 9) {
      expect(resumed.lastError).toBe("invalid_response");
      expect(resumed.studio?.planningDraft?.next).toBe(2);
      expect(resumed.studio?.events.at(-1)?.failure?.validationIssue).toContain(
        "Milestones",
      );
    } else {
      expect(resumed.lastError).toBeNull();
    }
  }
  expect(generatedFields).toEqual([
    ["architecture", "setup", "security"],
    ["requirements"],
    ["requirements"],
    ["design", "database", "api"],
    ["tasks"],
    ["tests"],
    ["milestones", "instructions"],
    ["milestones", "instructions"],
    ["assessment", "findings"],
  ]);
  expect(resumed.metrics.at(-1)?.usage?.outputTokens).toBe(9000);
  expect(resumed.studio?.pending).toBeUndefined();
  expect(resumed.studio?.implementation?.tests.map((test) => test.id)).toEqual([
    "P-01",
  ]);
  expect(resumed.studio?.planningDraft).toBeUndefined();
  expect(resumed.studio?.brief).toEqual(interviewed.studio?.brief);
  expect(resumed.studio?.turns).toEqual(interviewed.studio?.turns);
  const approved = await signOff(db, owner, id, 12);
  expect(
    readFiles(db, owner, id, approved.approvedSnapshotId!)["TESTING.md"],
  ).toContain("Dos intentos simultáneos producen una reserva");
});
