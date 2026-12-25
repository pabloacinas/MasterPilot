import { Hono } from "hono";
import { z } from "zod";
import { sql } from "drizzle-orm";
import {
  aiIdeaSchema,
  providerInputSchema,
  githubExportSchema,
  type ApiError,
} from "@masterpilot/contracts";
import type { LocalDatabase } from "./db/local.ts";
import { Vault } from "./vault.ts";
import { ProviderStore } from "./providers-store.ts";
import { GithubService } from "./github.ts";
import {
  archiveSession,
  deleteSession,
  duplicateSession,
  createSession,
  getSession,
  listSessions,
  renameSession,
} from "./ai/session.ts";
import { signOff, runStudio, preview, readFiles } from "./ai/studio.ts";
import { command } from "@masterpilot/contracts";
import { testConnection, ProviderError } from "./ai/providers.ts";

const LOCAL_OWNER = "local-researcher";
const creditSchema = z.object({ allowCredits: z.boolean().default(false) });
const version = z.object({ revision: z.number().int().positive() }).strict();
const connectSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("cli") }),
  z.object({ mode: z.literal("token"), token: z.string().min(1).max(4096) }),
]);

export function createApp(
  db: LocalDatabase,
  vault: Vault,
  fetcher: typeof fetch = fetch,
  getCliToken?: () => Promise<string>,
) {
  const app = new Hono();
  const providers = new ProviderStore(db, vault, fetcher);
  const github = new GithubService(db, vault, fetcher, getCliToken);

  app.use("/api/*", async (c, next) => {
    const hostname = new URL(c.req.url).hostname;
    const origin = c.req.header("Origin");
    const local = ["127.0.0.1", "localhost", "[::1]"];
    if (
      !local.includes(hostname) ||
      (origin &&
        ![
          "http://127.0.0.1:5173",
          "http://localhost:5173",
          "http://127.0.0.1:8787",
          "http://localhost:8787",
        ].includes(origin))
    )
      return c.json(
        { error: { code: "local_only", message: "Local requests only." } },
        403,
      );
    if (
      !["GET", "HEAD", "OPTIONS"].includes(c.req.method) &&
      !c.req.header("Content-Type")?.includes("application/json")
    )
      return c.json(
        { error: { code: "invalid_input", message: "JSON request required." } },
        415,
      );
    c.header("Cache-Control", "no-store");
    await next();
  });

  app.get("/api/health", (c) => {
    try {
      db.get(sql.raw("SELECT 1"));
      return c.json({
        service: "masterpilot-api",
        status: "ok",
        database: "available",
      });
    } catch {
      return c.json(
        {
          service: "masterpilot-api",
          status: "unavailable",
          database: "unavailable",
        },
        503,
      );
    }
  });
  app.get("/api/providers", (c) => c.json(providers.list()));
  app.post("/api/providers", async (c) =>
    c.json(providers.save(providerInputSchema.parse(await c.req.json())), 201),
  );
  app.post("/api/providers/:id/select", (c) => {
    providers.select(z.uuid().parse(c.req.param("id")));
    return c.json({ ok: true });
  });
  app.delete("/api/providers/:id", (c) => {
    providers.remove(z.uuid().parse(c.req.param("id")));
    return c.json({ ok: true });
  });
  app.post("/api/providers/check", async (c) => {
    const input = providerInputSchema
      .pick({
        id: true,
        kind: true,
        baseUrl: true,
        apiKey: true,
      })
      .parse(await c.req.json());
    return c.json(await providers.draftModels(input));
  });
  app.get("/api/providers/:id/models", async (c) =>
    c.json(await providers.models(z.uuid().parse(c.req.param("id")))),
  );
  app.post("/api/providers/:id/test", async (c) => {
    const { allowCredits } = creditSchema.parse(await c.req.json());
    return c.json(
      await testConnection(
        providers.provider(z.uuid().parse(c.req.param("id")), allowCredits),
      ),
    );
  });
  app.get("/api/ai/sessions", (c) => c.json(listSessions(db, LOCAL_OWNER)));
  app.post("/api/ai/sessions", async (c) =>
    c.json(
      await createSession(
        db,
        LOCAL_OWNER,
        aiIdeaSchema.parse(await c.req.json()),
      ),
      201,
    ),
  );
  app.get("/api/ai/sessions/:id", async (c) =>
    c.json(
      await getSession(db, z.uuid().parse(c.req.param("id")), LOCAL_OWNER),
    ),
  );
  app.post("/api/ai/sessions/:id/rename", async (c) =>
    c.json(
      await renameSession(
        db,
        LOCAL_OWNER,
        z.uuid().parse(c.req.param("id")),
        z.object({ title: z.string() }).parse(await c.req.json()).title,
      ),
    ),
  );
  app.post("/api/ai/sessions/:id/archive", async (c) =>
    c.json(
      await archiveSession(
        db,
        LOCAL_OWNER,
        z.uuid().parse(c.req.param("id")),
        z.object({ archived: z.boolean() }).parse(await c.req.json()).archived,
      ),
    ),
  );
  app.post("/api/ai/sessions/:id/duplicate", async (c) =>
    c.json(
      await duplicateSession(
        db,
        LOCAL_OWNER,
        z.uuid().parse(c.req.param("id")),
      ),
      201,
    ),
  );
  app.delete("/api/ai/sessions/:id", async (c) => {
    await deleteSession(db, LOCAL_OWNER, z.uuid().parse(c.req.param("id")));
    return c.json({ ok: true });
  });
  app.post("/api/ai/sessions/:id/turn", async (c) => {
    const data = command.parse(await c.req.json());
    return c.json(
      await runStudio(
        db,
        LOCAL_OWNER,
        z.uuid().parse(c.req.param("id")),
        data,
        providers.provider(data.providerId, data.allowCredits),
      ),
    );
  });
  app.post("/api/ai/sessions/:id/approve", async (c) => {
    const { revision } = version.parse(await c.req.json());
    return c.json(
      await signOff(
        db,
        LOCAL_OWNER,
        z.uuid().parse(c.req.param("id")),
        revision,
      ),
    );
  });
  app.get("/api/ai/sessions/:id/preview", async (c) =>
    c.json(
      preview(
        await getSession(db, z.uuid().parse(c.req.param("id")), LOCAL_OWNER),
        Number(c.req.query("revision")),
      ),
    ),
  );
  app.get("/api/ai/sessions/:id/exports", (c) =>
    c.json(
      readFiles(
        db,
        LOCAL_OWNER,
        z.uuid().parse(c.req.param("id")),
        z.uuid().parse(c.req.query("snapshot")),
      ),
    ),
  );
  app.get("/api/github/status", async (c) => c.json(await github.status()));
  app.post("/api/github/connect", async (c) => {
    const input = connectSchema.parse(await c.req.json());
    return c.json(
      await github.connect(
        input.mode,
        input.mode === "token" ? input.token : undefined,
      ),
    );
  });
  app.post("/api/github/disconnect", (c) => {
    github.disconnect();
    return c.json({ ok: true });
  });
  app.post("/api/github/export", async (c) => {
    const { sessionId, snapshot, login, ...data } = githubExportSchema
      .omit({ files: true })
      .extend({
        sessionId: z.uuid(),
        snapshot: z.uuid(),
        login: z.string().min(1),
      })
      .strict()
      .parse(await c.req.json());
    return c.json(
      await github.publish(
        { ...data, files: readFiles(db, LOCAL_OWNER, sessionId, snapshot) },
        login,
      ),
    );
  });

  app.notFound((c) =>
    c.json({ error: { code: "not_found", message: "Route not found." } }, 404),
  );
  app.onError((error, c) => {
    const known =
      error instanceof ProviderError
        ? error.code
        : error instanceof z.ZodError
          ? "invalid_input"
          : /^(github_[a-z0-9_]+|provider_not_found|provider_models_unavailable|api_key_required|authorization_required|provider_unavailable|quota_exhausted|sensitive_content|session_busy|session_archived|unresolved_decisions|approval_required|session_changed)$/.test(
                error.message,
              )
            ? error.message
            : "request_failed";
    const response: ApiError = {
      error: {
        code: known,
        message:
          known === "invalid_input"
            ? "Invalid request data."
            : "Request could not be completed.",
      },
    };
    return c.json(response, known === "authorization_required" ? 403 : 400);
  });
  return app;
}
