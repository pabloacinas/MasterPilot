import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { eq } from "drizzle-orm";
import {
  githubExportSchema,
  type GithubExport,
  type GithubStatus,
} from "@masterpilot/contracts";
import type { LocalDatabase } from "./db/local.ts";
import { githubExports, serviceMetadata } from "./db/schema.ts";
import { getMetadata, setMetadata } from "./providers-store.ts";
import type { Vault } from "./vault.ts";

const command = promisify(execFile);
type GithubFetcher = typeof fetch;

async function cliToken(): Promise<string> {
  try {
    const { stdout } = await command(
      "gh",
      ["auth", "token", "--hostname", "github.com"],
      { windowsHide: true, timeout: 10000 },
    );
    const token = stdout.trim();
    if (!token) throw new Error("missing token");
    return token;
  } catch {
    throw new Error("github_cli_not_authenticated");
  }
}

export class GithubService {
  constructor(
    private readonly db: LocalDatabase,
    private readonly vault: Vault,
    private readonly fetcher: GithubFetcher = fetch,
    private readonly getCliToken: () => Promise<string> = cliToken,
  ) {}

  private async api(
    path: string,
    token: string,
    method = "GET",
    body?: unknown,
  ): Promise<any> {
    const response = await this.fetcher("https://api.github.com" + path, {
      method,
      headers: {
        Authorization: "Bearer " + token,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
        "User-Agent": "MasterPilot-local",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: "error",
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new Error("github_http_" + response.status);
    return response.status === 204 ? null : response.json();
  }

  private async token(): Promise<string> {
    const mode = getMetadata(this.db, "github-mode");
    if (mode === "cli") return this.getCliToken();
    const cipher = getMetadata(this.db, "github-token");
    if (mode === "token" && cipher)
      return this.vault.decrypt(cipher, "github-token");
    throw new Error("github_not_connected");
  }

  async connect(mode: "cli" | "token", token?: string): Promise<GithubStatus> {
    const secret = mode === "cli" ? await this.getCliToken() : token?.trim();
    if (!secret) throw new Error("github_token_required");
    const user = await this.api("/user", secret);
    if (typeof user.login !== "string") throw new Error("github_invalid_user");
    this.db.transaction((tx) => {
      setMetadata(this.db, "github-mode", mode);
      if (mode === "token")
        setMetadata(
          this.db,
          "github-token",
          this.vault.encrypt(secret, "github-token"),
        );
      else
        tx.delete(serviceMetadata)
          .where(eq(serviceMetadata.key, "github-token"))
          .run();
    });
    return { connected: true, login: user.login, mode };
  }

  async status(): Promise<GithubStatus> {
    const mode = getMetadata(this.db, "github-mode");
    if (mode !== "cli" && mode !== "token")
      return { connected: false, login: null, mode: null };
    try {
      const user = await this.api("/user", await this.token());
      if (typeof user.login !== "string")
        throw new Error("github_invalid_user");
      return { connected: true, login: user.login, mode };
    } catch {
      return { connected: false, login: null, mode };
    }
  }

  disconnect() {
    for (const key of ["github-mode", "github-token"])
      this.db.delete(serviceMetadata).where(eq(serviceMetadata.key, key)).run();
  }

  async publish(raw: GithubExport) {
    const data = githubExportSchema.parse(raw);
    const token = await this.token();
    const contentHash = createHash("sha256")
      .update(JSON.stringify(data.files, Object.keys(data.files).sort()))
      .digest("hex");
    const prior = this.db
      .select()
      .from(githubExports)
      .where(eq(githubExports.id, data.requestId))
      .get();
    if (prior?.contentHash && prior.contentHash !== contentHash)
      throw new Error("github_export_content_changed");
    if (prior?.status === "complete") return prior;
    if (prior?.name && prior.name !== data.name)
      throw new Error("github_request_name_changed");
    if (prior?.status === "running")
      throw new Error("github_export_in_progress");
    this.db
      .insert(githubExports)
      .values({
        id: data.requestId,
        name: data.name,
        contentHash,
        status: "running",
        updatedAt: new Date().toISOString(),
      })
      .onConflictDoUpdate({
        target: githubExports.id,
        set: {
          status: "running",
          error: null,
          updatedAt: new Date().toISOString(),
        },
      })
      .run();
    let fullName = prior?.fullName ?? null;
    let url = prior?.url ?? null;
    try {
      const repository = fullName
        ? await this.api("/repos/" + fullName, token)
        : await this.api("/user/repos", token, "POST", {
            name: data.name,
            private: true,
            auto_init: true,
            description: "Prepared with MasterPilot",
          });
      if (
        !repository.private ||
        typeof repository.full_name !== "string" ||
        !repository.default_branch
      )
        throw new Error("github_private_repository_required");
      fullName = repository.full_name;
      url = repository.html_url;
      this.db
        .update(githubExports)
        .set({ fullName, url, updatedAt: new Date().toISOString() })
        .where(eq(githubExports.id, data.requestId))
        .run();
      const root = "/repos/" + fullName;
      const branch = repository.default_branch as string;
      const reference = await this.api(
        root + "/git/ref/heads/" + encodeURIComponent(branch),
        token,
      );
      const base = await this.api(
        root + "/git/commits/" + reference.object.sha,
        token,
      );
      const message = "MasterPilot export " + data.requestId;
      if (base.message !== message) {
        const tree = await this.api(root + "/git/trees", token, "POST", {
          base_tree: base.tree.sha,
          tree: Object.entries(data.files).map(([path, content]) => ({
            path,
            mode: "100644",
            type: "blob",
            content,
          })),
        });
        const commit = await this.api(root + "/git/commits", token, "POST", {
          message,
          tree: tree.sha,
          parents: [reference.object.sha],
        });
        await this.api(
          root + "/git/refs/heads/" + encodeURIComponent(branch),
          token,
          "PATCH",
          { sha: commit.sha, force: false },
        );
      }
      this.db
        .update(githubExports)
        .set({
          status: "complete",
          error: null,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(githubExports.id, data.requestId))
        .run();
    } catch (error) {
      this.db
        .update(githubExports)
        .set({
          status: "failed",
          fullName,
          url,
          error:
            error instanceof Error && /^github_[a-z0-9_]+$/.test(error.message)
              ? error.message
              : "github_export_failed",
          updatedAt: new Date().toISOString(),
        })
        .where(eq(githubExports.id, data.requestId))
        .run();
    }
    return this.db
      .select()
      .from(githubExports)
      .where(eq(githubExports.id, data.requestId))
      .get()!;
  }
}
