import { setTimeout as delay } from "node:timers/promises";

const healthUrl = "http://127.0.0.1:8787/api/health";
const deadline = Date.now() + 30_000;

while (Date.now() < deadline) {
  try {
    const response = await fetch(healthUrl, {
      signal: AbortSignal.timeout(1000),
    });
    const health = await response.json();
    if (
      response.ok &&
      health.service === "masterpilot-api" &&
      health.status === "ok"
    ) {
      process.exit(0);
    }
  } catch {
    // The local API may still be starting or applying SQLite migrations.
  }
  await delay(250);
}

console.error(
  "La API local de MasterPilot no está disponible en " +
    healthUrl +
    ". Revisa la salida de [api].",
);
process.exitCode = 1;
