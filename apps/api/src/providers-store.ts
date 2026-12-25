import { eq } from "drizzle-orm";
import {
  providerInputSchema,
  providerProfileSchema,
  type ProviderInput,
  type ProviderProfile,
} from "@masterpilot/contracts";
import type { LocalDatabase } from "./db/local.ts";
import { providerProfiles, serviceMetadata } from "./db/schema.ts";
import { Vault } from "./vault.ts";
import { configurableProvider, type AiProvider } from "./ai/providers.ts";

export function getMetadata(db: LocalDatabase, key: string): string | null {
  return (
    db.select().from(serviceMetadata).where(eq(serviceMetadata.key, key)).get()
      ?.value ?? null
  );
}
export function setMetadata(db: LocalDatabase, key: string, value: string) {
  db.insert(serviceMetadata)
    .values({ key, value })
    .onConflictDoUpdate({ target: serviceMetadata.key, set: { value } })
    .run();
}

export class ProviderStore {
  constructor(
    private readonly db: LocalDatabase,
    private readonly vault: Vault,
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  list(): ProviderProfile[] {
    const active = getMetadata(this.db, "selected-provider");
    return this.db
      .select()
      .from(providerProfiles)
      .all()
      .map((row) =>
        providerProfileSchema.parse({
          id: row.id,
          name: row.name,
          kind: row.kind,
          baseUrl: row.baseUrl,
          model: row.model,
          billing: row.billing,
          configured: !!row.keyCipher,
          selected: active === row.id,
        }),
      );
  }

  save(raw: ProviderInput): ProviderProfile {
    const input = providerInputSchema.parse(raw);
    const id = input.id ?? crypto.randomUUID();
    const previous = this.db
      .select()
      .from(providerProfiles)
      .where(eq(providerProfiles.id, id))
      .get();
    if (input.id && !previous) throw new Error("provider_not_found");
    if (
      !input.apiKey &&
      (!previous ||
        previous.kind !== input.kind ||
        previous.baseUrl !== input.baseUrl)
    )
      throw new Error("api_key_required");
    const keyCipher = input.apiKey
      ? this.vault.encrypt(input.apiKey, "provider:" + id)
      : previous!.keyCipher;
    const values = {
      name: input.name,
      kind: input.kind,
      baseUrl: input.baseUrl,
      model: input.model,
      billing: input.billing,
      keyCipher,
    };
    this.db.transaction((tx) => {
      tx.insert(providerProfiles)
        .values({ id, ...values, createdAt: new Date().toISOString() })
        .onConflictDoUpdate({ target: providerProfiles.id, set: values })
        .run();
      if (!getMetadata(this.db, "selected-provider"))
        setMetadata(this.db, "selected-provider", id);
    });
    return this.list().find((profile) => profile.id === id)!;
  }

  select(id: string) {
    if (!this.list().some((profile) => profile.id === id))
      throw new Error("provider_not_found");
    setMetadata(this.db, "selected-provider", id);
  }

  remove(id: string) {
    this.db.transaction((tx) => {
      tx.delete(providerProfiles).where(eq(providerProfiles.id, id)).run();
      if (getMetadata(this.db, "selected-provider") === id) {
        const next = tx.select().from(providerProfiles).get();
        if (next) setMetadata(this.db, "selected-provider", next.id);
        else
          tx.delete(serviceMetadata)
            .where(eq(serviceMetadata.key, "selected-provider"))
            .run();
      }
    });
  }

  async models(id: string): Promise<string[]> {
    const row = this.db
      .select()
      .from(providerProfiles)
      .where(eq(providerProfiles.id, id))
      .get();
    if (!row) throw new Error("provider_not_found");
    const key = this.vault.decrypt(row.keyCipher, "provider:" + id);
    return this.fetchModels(
      providerInputSchema.pick({ kind: true, baseUrl: true }).parse(row),
      key,
    );
  }

  async draftModels(input: Omit<ProviderInput, "model" | "billing" | "name">) {
    if (input.apiKey) return this.fetchModels(input, input.apiKey);
    if (!input.id) throw new Error("api_key_required");
    const profile = this.list().find((row) => row.id === input.id);
    if (
      !profile ||
      profile.baseUrl !== input.baseUrl ||
      profile.kind !== input.kind
    )
      throw new Error("api_key_required");
    return this.models(profile.id);
  }

  private async fetchModels(
    { kind, baseUrl }: Pick<ProviderInput, "kind" | "baseUrl">,
    key: string,
  ): Promise<string[]> {
    const headers: Record<string, string> =
      kind === "gemini"
        ? { "x-goog-api-key": key }
        : kind === "anthropic"
          ? { "x-api-key": key, "anthropic-version": "2023-06-01" }
          : { Authorization: "Bearer " + key };
    const url = new URL(baseUrl + "/models");
    if (kind === "gemini") url.searchParams.set("pageSize", "100");
    const signal = AbortSignal.timeout(20000);
    const models = new Set<string>();
    const seen = new Set<string>();
    while (true) {
      let response: Response;
      try {
        response = await this.fetcher(url.toString(), {
          headers,
          redirect: "error",
          signal,
        });
      } catch {
        throw new Error("provider_unavailable");
      }
      if ([401, 403].includes(response.status))
        throw new Error("authorization_required");
      if (response.status === 429) throw new Error("quota_exhausted");
      if (!response.ok) throw new Error("provider_models_unavailable");
      const payload = await response.json().catch(() => null);
      const entries = kind === "gemini" ? payload?.models : payload?.data;
      if (!Array.isArray(entries))
        throw new Error("provider_models_unavailable");
      for (const entry of entries) {
        const id =
          kind === "gemini"
            ? entry?.supportedGenerationMethods?.includes("generateContent") &&
              typeof entry.name === "string" &&
              entry.name.replace(/^models\//, "")
            : entry?.id;
        if (
          typeof id === "string" &&
          providerInputSchema.shape.model.safeParse(id).success
        )
          models.add(id);
      }
      const cursor =
        kind === "gemini"
          ? payload.nextPageToken
          : kind === "anthropic" && payload.has_more
            ? payload.last_id
            : undefined;
      if (!cursor) break;
      if (typeof cursor !== "string" || seen.has(cursor))
        throw new Error("provider_models_unavailable");
      seen.add(cursor);
      url.searchParams.set(
        kind === "gemini" ? "pageToken" : "after_id",
        cursor,
      );
    }
    return [...models].sort();
  }

  provider(id: string, allowCredits: boolean): AiProvider {
    const row = this.db
      .select()
      .from(providerProfiles)
      .where(eq(providerProfiles.id, id))
      .get();
    if (!row) throw new Error("provider_not_found");
    const config = providerInputSchema.parse({
      name: row.name,
      kind: row.kind,
      baseUrl: row.baseUrl,
      model: row.model,
      billing: row.billing,
    });
    return configurableProvider(
      config,
      this.vault.decrypt(row.keyCipher, "provider:" + id),
      allowCredits,
      this.fetcher,
    );
  }
}
