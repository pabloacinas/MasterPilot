import { env } from "cloudflare:workers";
import { drizzle } from "drizzle-orm/d1";
import { describe, expect, it } from "vitest";
import { healthSchema, apiErrorSchema } from "@masterpilot/contracts";
import { app } from "../src/index.ts";
import { serviceMetadata } from "../src/db/schema.ts";

describe("Hono worker and D1 integration", () => {
  const db = (env as unknown as {DB: D1Database}).DB;

  it("responds with the shared health contract over local D1", async () => {
    const response = await app.request("/api/health", {}, { DB: db });
    expect(response.status).toBe(200);
    expect(healthSchema.parse(await response.json())).toEqual({
      service: "masterpilot-api", status: "ok", database: "available",
    });
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });

  it("writes and reads service metadata through Drizzle", async () => {
    await db.exec("CREATE TABLE IF NOT EXISTS service_metadata (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)");
    const database = drizzle(db);
    await database.insert(serviceMetadata).values({key: "test-schema", value: "1"});
    expect(await database.select().from(serviceMetadata)).toContainEqual({key:"test-schema", value:"1"});
  });

  it("reports an unavailable binding without exposing internals", async () => {
    const response = await app.request("/api/health", {}, { DB: {} as D1Database });
    expect(response.status).toBe(503);
    expect(healthSchema.parse(await response.json()).database).toBe("unavailable");
  });

  it("responds with an error contract for unsupported API routes", async () => {
    const response = await app.request("/api/absent", {}, { DB: db });
    expect(response.status).toBe(404);
    expect(apiErrorSchema.parse(await response.json()).error.code).toBe("not_found");
  });
});
