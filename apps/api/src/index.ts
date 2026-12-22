import { drizzle } from "drizzle-orm/d1";
import { sql } from "drizzle-orm";
import { Hono } from "hono";
import { healthSchema, type ApiError } from "@masterpilot/contracts";

export type Bindings = { DB: D1Database };
export const app = new Hono<{ Bindings: Bindings }>();

app.get("/api/health", async (c) => {
  c.header("Cache-Control", "no-store");
  try {
    await drizzle(c.env.DB).get(sql.raw("SELECT 1"));
    return c.json(healthSchema.parse({
      service: "masterpilot-api", status: "ok", database: "available",
    }));
  } catch {
    return c.json(healthSchema.parse({
      service: "masterpilot-api", status: "unavailable", database: "unavailable",
    }), 503);
  }
});

app.notFound((c) => {
  const response: ApiError = { error: { code: "not_found", message: "Route not found." } };
  return c.json(response, 404);
});

app.onError((_error, c) => {
  const response: ApiError = { error: { code: "internal_error", message: "Unexpected server error." } };
  return c.json(response, 500);
});

export default app;
