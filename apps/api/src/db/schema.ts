/** Metadata belonging to the MasterPilot service, rather than user data. */
import { sqliteTable, text } from "drizzle-orm/sqlite-core";

export const serviceMetadata = sqliteTable("service_metadata", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
