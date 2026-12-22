import { serve } from "@hono/node-server";
import { createApp } from "./index.ts";
import { openDatabase, dataDirectory } from "./db/local.ts";
import { Vault } from "./vault.ts";

const directory = dataDirectory();
const { db, close } = openDatabase(directory);
const app = createApp(db, Vault.open(directory));
const server = serve(
  { fetch: app.fetch, hostname: "127.0.0.1", port: 8787 },
  () => {
    console.log("MasterPilot local API: http://127.0.0.1:8787");
  },
);
process.once("SIGINT", () => {
  server.close(() => close());
});
process.once("SIGTERM", () => {
  server.close(() => close());
});
