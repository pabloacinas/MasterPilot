/** Metadata belonging to the MasterPilot service, rather than user data. */
import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

export const serviceMetadata = sqliteTable("service_metadata", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const aiSessions = sqliteTable(
  "ai_sessions",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id").notNull(),
    title: text("title"),
    experimentKind: text("experiment_kind").notNull().default("project"),
    archivedAt: text("archived_at"),
    deletedAt: text("deleted_at"),
    idea: text("idea").notNull(),
    context: text("context").notNull(),
    locale: text("locale").notNull(),
    status: text("status").notNull(),
    discoveryJson: text("discovery_json"),
    studioJson: text("studio_json"),
    planJson: text("plan_json"),
    metricsJson: text("metrics_json").notNull().default("[]"),
    clarificationsJson: text("clarifications_json").notNull().default("[]"),
    approvedSnapshotId: text("approved_snapshot_id"),
    approvedAt: text("approved_at"),
    attemptId: text("attempt_id"),
    leaseUntil: integer("lease_until").notNull().default(0),
    lastError: text("last_error"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [index("ai_sessions_owner").on(table.ownerId)],
);

export const providerProfiles = sqliteTable("provider_profiles", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  kind: text("kind").notNull(),
  baseUrl: text("base_url").notNull(),
  model: text("model").notNull(),
  billing: text("billing").notNull(),
  keyCipher: text("key_cipher").notNull(),
  createdAt: text("created_at").notNull(),
});

export const githubExports = sqliteTable("github_exports", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  contentHash: text("content_hash"),
  status: text("status").notNull(),
  fullName: text("full_name"),
  url: text("url"),
  error: text("error"),
  updatedAt: text("updated_at").notNull(),
});

export const approvedSnapshots = sqliteTable(
  "approved_snapshots",
  {
    id: text("id").primaryKey(),
    sessionId: text("session_id")
      .notNull()
      .references(() => aiSessions.id),
    contentJson: text("content_json").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [index("approved_snapshots_session").on(table.sessionId)],
);
