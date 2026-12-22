/** Metadata belonging to the MasterPilot service, rather than user data. */
import { sqliteTable, text } from "drizzle-orm/sqlite-core";

export const serviceMetadata = sqliteTable("service_metadata", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
import { integer, index } from "drizzle-orm/sqlite-core";

export const aiSessions = sqliteTable("ai_sessions", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull(),
  idea: text("idea").notNull(),
  context: text("context").notNull(),
  locale: text("locale").notNull(),
  status: text("status").notNull(),
  discoveryJson: text("discovery_json"),
  planJson: text("plan_json"),
  metricsJson: text("metrics_json").notNull().default("[]"),
  attemptId: text("attempt_id"),
  leaseUntil: integer("lease_until").notNull().default(0),
  lastError: text("last_error"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
}, table => [index("ai_sessions_owner").on(table.ownerId)]);

export const aiReservations = sqliteTable("ai_reservations", {
  id: text("id").primaryKey(),
  day: text("day").notNull(),
  ownerId: text("owner_id").notNull(),
  tier: text("tier").notNull(),
  neurons: integer("neurons").notNull(),
  observedEstimate: integer("observed_estimate"),
  state: text("state").notNull(),
}, table => [index("ai_reservations_day").on(table.day, table.tier, table.ownerId)]);
