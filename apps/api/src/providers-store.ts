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
    const headers: Record<string, string> =
      row.kind === "gemini"
        ? { "x-goog-api-key": key }
        : row.kind === "anthropic"
          ? { "x-api-key": key, "anthropic-version": "2023-06-01" }
          : { Authorization: "Bearer " + key };
    const url =
      row.baseUrl + "/models" + (row.kind === "gemini" ? "?pageSize=100" : "");
    const response = await this.fetcher(url, {
      headers,
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error("provider_models_unavailable");
    const payload = (await response.json()) as {
      models?: { name: string; supportedGenerationMethods?: string[] }[];
      data?: { id: string }[];
    };
    const models =
      row.kind === "gemini"
        ? (payload.models ?? [])
            .filter((model) =>
              model.supportedGenerationMethods?.includes("generateContent"),
            )
            .map((model) =>
              model.name.startsWith("models/")
                ? model.name.slice(7)
                : model.name,
            )
        : (payload.data ?? []).map((model) => model.id);
    return [
      ...new Set(
        models.filter(
          (model) => typeof model === "string" && model.length <= 160,
        ),
      ),
    ].sort();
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
