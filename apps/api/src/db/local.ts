import Database from "better-sqlite3";
import {
  drizzle,
  type BetterSQLite3Database,
} from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { homedir } from "node:os";
import * as schema from "./schema.ts";

export type LocalDatabase = BetterSQLite3Database<typeof schema>;
export const dataDirectory = () =>
  resolve(
    process.env.MASTERPILOT_DATA_DIR || join(homedir(), ".masterpilot-local"),
  );

export function openDatabase(directory = dataDirectory(), memory = false) {
  if (!memory) mkdirSync(directory, { recursive: true, mode: 0o700 });
  const sqlite = new Database(
    memory ? ":memory:" : join(directory, "masterpilot.sqlite"),
  );
  sqlite.pragma("foreign_keys = ON");
  if (!memory) sqlite.pragma("journal_mode = WAL");
  const db = drizzle(sqlite, { schema });
  migrate(db, {
    migrationsFolder: resolve(import.meta.dirname, "../../drizzle"),
  });
  return { db, close: () => sqlite.close() };
}
