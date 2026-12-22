import { randomBytes } from "node:crypto";
import { writeFile } from "node:fs/promises";

try {
  await writeFile(".dev.vars.ai-lab", "AI_LAB_TOKEN=" + randomBytes(32).toString("hex") + "\n", {flag: "wx", mode: 0o600});
  console.log("Created local lab token (ignored by Git).");
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  console.log("Local lab token already exists.");
}
