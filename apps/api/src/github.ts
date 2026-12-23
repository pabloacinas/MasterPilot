import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { and, eq } from "drizzle-orm";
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

  async publish(raw: GithubExport, expectedLogin?: string) {
    const data = githubExportSchema.parse(raw);
    const token = await this.token();
    if (
      expectedLogin &&
      (await this.api("/user", token)).login !== expectedLogin
    )
      throw Error("github_not_connected");
    const contentHash = createHash("sha256")
      .update(JSON.stringify(data.files, Object.keys(data.files).sort()))
      .digest("hex");
    // Recover the original publication after a browser refresh.
    const previous =
      expectedLogin &&
      this.db
        .select()
        .from(githubExports)
        .where(
          and(
            eq(githubExports.fullName, expectedLogin + "/" + data.name),
            eq(githubExports.contentHash, contentHash),
          ),
        )
        .get();
    if (previous) data.requestId = previous.id;
    const prior = this.db
      .select()
      .from(githubExports)
      .where(eq(githubExports.id, data.requestId))
      .get();
    if (prior?.contentHash && prior.contentHash !== contentHash)
      throw new Error("github_export_content_changed");
    if (prior?.name && prior.name !== data.name)
      throw new Error("github_request_name_changed");
    if (
      expectedLogin &&
      prior?.fullName &&
      prior.fullName !== expectedLogin + "/" + data.name
    )
      throw Error("github_request_name_changed");
    if (prior?.status === "complete") {
      if (expectedLogin && prior.fullName) {
        const repo = await this.api("/repos/" + prior.fullName, token);
        if (!repo.private || repo.full_name !== prior.fullName)
          throw Error("github_private_repository_required");
        const published = await this.api(
          "/repos/" +
            prior.fullName +
            "/git/trees/" +
            encodeURIComponent(repo.default_branch) +
            "?recursive=1",
          token,
        );
        verifyFiles(data.files, published.tree);
      }
      return prior;
    }
    if (
      prior?.status === "running" &&
      Date.now() - Date.parse(prior.updatedAt) < 600000
    )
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
      let expectedCommit = reference.object.sha;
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
        expectedCommit = commit.sha;
        await this.api(
          root + "/git/refs/heads/" + encodeURIComponent(branch),
          token,
          "PATCH",
          { sha: commit.sha, force: false },
        );
      }
      const published = await this.api(
        root + "/git/trees/" + encodeURIComponent(branch) + "?recursive=1",
        token,
      );
      if (published.sha !== expectedCommit)
        throw Error("github_verification_failed");
      verifyFiles(data.files, published.tree);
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

function verifyFiles(
  files: Record<string, string>,
  tree: { path: string; sha: string }[],
) {
  for (const [path, content] of Object.entries(files)) {
    const sha = createHash("sha1")
      .update("blob " + Buffer.byteLength(content) + "\0")
      .update(content)
      .digest("hex");
    if (!tree.some((entry) => entry.path === path && entry.sha === sha))
      throw Error("github_verification_failed");
  }
}
