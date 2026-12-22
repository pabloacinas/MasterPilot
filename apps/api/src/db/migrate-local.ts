import { openDatabase } from "./local.ts";
const database = openDatabase();
database.close();
console.log("Local SQLite migrations applied.");
