import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { randomBytes, createHash } from "node:crypto";
import { openDatabase } from "../src/db/local.ts";
import { Vault } from "../src/vault.ts";
import { createApp } from "../src/index.ts";
import { providerProfiles } from "../src/db/schema.ts";
import { ProviderStore } from "../src/providers-store.ts";
import { GithubService } from "../src/github.ts";

let database: ReturnType<typeof openDatabase>;
let vault: Vault;
const profile = {
  name: "Gemini test",
  kind: "gemini" as const,
  baseUrl: "https://generativelanguage.googleapis.com/v1beta",
  model: "gemini-3.5-flash-lite",
  billing: "free" as const,
  apiKey: "example-test-key",
};
beforeEach(() => {
  database = openDatabase("", true);
  vault = new Vault(randomBytes(32));
});
afterEach(() => database.close());

describe("local server and vault", () => {
  it("uses the migrated SQLite database and blocks external origins", async () => {
    const app = createApp(database.db, vault);
    const healthy = await app.request("http://localhost/api/health");
    expect(await healthy.json()).toEqual({
      service: "masterpilot-api",
      status: "ok",
      database: "available",
    });
    expect((await app.request("http://evil.example/api/health")).status).toBe(
      403,
    );
    expect(
      (
        await app.request("http://localhost/api/providers", {
          method: "POST",
          headers: {
            Origin: "https://evil.example",
            "Content-Type": "application/json",
          },
          body: JSON.stringify(profile),
        })
      ).status,
    ).toBe(403);
  });
  it("encrypts credentials, returns sanitized profiles, and requires a new key after endpoint changes", async () => {
    const store = new ProviderStore(database.db, vault);
    const saved = store.save(profile);
    expect(saved.configured).toBe(true);
    expect(saved.selected).toBe(true);
    expect(JSON.stringify(store.list())).not.toContain(profile.apiKey);
    const row = database.db.select().from(providerProfiles).get()!;
    expect(row.keyCipher).not.toContain(profile.apiKey);
    expect(vault.decrypt(row.keyCipher, "provider:" + row.id)).toBe(
      profile.apiKey,
    );
    expect(() =>
      store.save({ ...saved, baseUrl: "https://example.com/v1" }),
    ).toThrow("api_key_required");
    expect(() =>
      store.save({ ...saved, model: "gemini-3.1-flash-lite" }),
    ).not.toThrow();
    store.remove(saved.id);
    expect(store.list()).toEqual([]);
  });
  it("checks a draft key without saving it and returns all Gemini generation pages", async () => {
    const fetcher = vi.fn(async (url: string, init?: RequestInit) => {
      expect(init?.headers).toMatchObject({ "x-goog-api-key": profile.apiKey });
      return new URL(url).searchParams.has("pageToken")
        ? Response.json({
            models: [
              {
                name: "models/second",
                supportedGenerationMethods: ["generateContent"],
              },
            ],
          })
        : Response.json({
            models: [
              {
                name: "models/first",
                supportedGenerationMethods: ["generateContent"],
              },
              {
                name: "models/embedding",
                supportedGenerationMethods: ["embedContent"],
              },
            ],
            nextPageToken: "page-two",
          });
    });
    const app = createApp(
      database.db,
      vault,
      fetcher as unknown as typeof fetch,
    );
    const response = await app.request("http://localhost/api/providers/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile),
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(["first", "second"]);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(database.db.select().from(providerProfiles).all()).toEqual([]);
  });
  it("never executes a credits-backed connection check without explicit consent", async () => {
    const fetcher = vi.fn(async () =>
      Response.json({
        choices: [{ message: { content: '{"ok":true}' } }],
        usage: { prompt_tokens: 2, completion_tokens: 3 },
      }),
    ) as unknown as typeof fetch;
    const store = new ProviderStore(database.db, vault, fetcher);
    const saved = store.save({
      ...profile,
      kind: "openai-compatible",
      baseUrl: "https://api.apimart.ai/v1",
      billing: "credits",
      name: "Test gateway",
    });
    expect(() => store.provider(saved.id, false)).toThrow(
      "authorization_required",
    );
    expect(fetcher).not.toHaveBeenCalled();
    const app = createApp(database.db, vault, fetcher);
    const denied = await app.request(
      "http://localhost/api/providers/" + saved.id + "/test",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: '{"allowCredits":false}',
      },
    );
    expect(denied.status).toBe(403);
    const approved = await app.request(
      "http://localhost/api/providers/" + saved.id + "/test",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: '{"allowCredits":true}',
      },
    );
    expect(approved.status).toBe(200);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});

describe("GitHub private delivery", () => {
  it("connects with local CLI and creates a private repository; identical request is idempotent", async () => {
    const calls: { url: string; method: string; body: any }[] = [];
    const fetcher = vi.fn(
      async (url: RequestInfo | URL, init?: RequestInit) => {
        const path = String(url).replace("https://api.github.com", "");
        const method = init?.method ?? "GET";
        const body = init?.body ? JSON.parse(String(init.body)) : null;
        calls.push({ url: path, method, body });
        if (path === "/user") return Response.json({ login: "researcher" });
        if (path === "/user/repos")
          return Response.json(
            {
              private: true,
              full_name: "researcher/local-demo",
              html_url: "https://github.com/researcher/local-demo",
              default_branch: "main",
            },
            { status: 201 },
          );
        if (path.endsWith("/git/ref/heads/main"))
          return Response.json({ object: { sha: "base" } });
        if (path.endsWith("/git/commits/base"))
          return Response.json({
            tree: { sha: "tree-base" },
            message: "initial",
          });
        if (path.endsWith("/git/trees"))
          return Response.json({ sha: "tree-new" });
        if (path.endsWith("/git/trees/main?recursive=1"))
          return Response.json({
            sha: "commit-new",
            tree: calls
              .find((c) => c.url.endsWith("/git/trees"))!
              .body.tree.map(
                ({ path, content }: { path: string; content: string }) => ({
                  path,
                  sha: createHash("sha1")
                    .update("blob " + Buffer.byteLength(content) + "\0")
                    .update(content)
                    .digest("hex"),
                }),
              ),
          });
        if (path.endsWith("/git/commits"))
          return Response.json({ sha: "commit-new" });
        if (path.endsWith("/git/refs/heads/main"))
          return Response.json({ object: { sha: "commit-new" } });
        return new Response(null, { status: 404 });
      },
    ) as unknown as typeof fetch;
    const github = new GithubService(
      database.db,
      vault,
      fetcher,
      async () => "fake-cli-token",
    );
    expect(await github.connect("cli")).toEqual({
      connected: true,
      login: "researcher",
      mode: "cli",
    });
    const input = {
      requestId: crypto.randomUUID(),
      name: "local-demo",
      confirmedPrivate: true as const,
      files: { "AGENTS.md": "Implement the plan", "SPEC.md": "Specification" },
    };
    const result = await github.publish(input);
    expect(result.status).toBe("complete");
    expect(calls.find((c) => c.url === "/user/repos")?.body.private).toBe(true);
    expect(
      calls.find((c) => c.url.endsWith("/git/trees"))?.body.tree,
    ).toHaveLength(2);
    expect(
      calls.find((c) => c.url.endsWith("/git/refs/heads/main"))?.body.force,
    ).toBe(false);
    const previous = calls.length;
    expect((await github.publish(input)).status).toBe("complete");
    expect(calls.length).toBe(previous);
    await expect(
      github.publish({ ...input, files: { "AGENTS.md": "changed" } }),
    ).rejects.toThrow("github_export_content_changed");
    github.disconnect();
    expect((await github.status()).connected).toBe(false);
  });
});
