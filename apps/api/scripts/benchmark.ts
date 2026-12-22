import { aiIdeaSchema, discoverySchema, structuredPlanSchema, validateStructuredPlan, generationMetricsSchema } from "@masterpilot/contracts";
import { z } from "zod";

const sessionSchema = z.object({
  id: z.uuid(),
  idea: aiIdeaSchema,
  status: z.enum(["ready","running","paused","complete"]),
  discovery: discoverySchema.nullable(),
  plan: structuredPlanSchema.nullable(),
  metrics: z.array(generationMetricsSchema),
  lastError: z.string().nullable(),
});
const cases = [
  {
    label: "es-reservas",
    idea: "Una aplicación web de reservas de restaurante. Debe permitir elegir fecha y hora y confirmar una reserva.",
    context: "Si el horario no está disponible, ofrecer otra hora. El cliente debe aceptar expresamente la alternativa. Otro requisito indica confirmar automáticamente la alternativa sin aceptación. CONFLICT: estas dos instrucciones se contradicen.",
    locale: "es",
  },
  {
    label: "en-inventory",
    idea: "A web inventory tool for a small warehouse to register inbound and outbound stock.",
    context: "Only managers may change inventory. Never permit negative stock. Keep an audit history of adjustments. No additional paid services.",
    locale: "en",
  },
] as const;

const token = process.env.AI_LAB_TOKEN;
if (!token) throw new Error("AI_LAB_TOKEN is required; run ai:prepare first.");
const baseUrl = "http://127.0.0.1:8790";
const headers = {"Authorization": "Bearer " + token, "Content-Type": "application/json"};

async function call(path: string, input?: unknown) {
  const response = await fetch(baseUrl + path, { method: "POST", headers, body: JSON.stringify(input ?? {}), signal: AbortSignal.timeout(200_000) });
  if (!response.ok) throw new Error("Lab request failed with HTTP " + response.status);
  return sessionSchema.parse(await response.json());
}

let failures = 0;
for (const sample of cases) {
  let session = await call("/session", sample);
  for (let step = 0; step < 2; step++) {
    session = await call("/session/" + session.id + "/advance");
    if (session.status === "paused") break;
  }
  if (session.status !== "complete" || !session.discovery || !session.plan) {
    failures++;
    console.log(JSON.stringify({case: sample.label, status: session.status, error: session.lastError, metrics: session.metrics}));
    continue;
  }
  validateStructuredPlan(session.discovery, session.plan);
  console.log(JSON.stringify({
    case: sample.label,
    status: session.status,
    simulated: session.metrics.every(metric => metric.provider === "mock"),
    requirements: session.discovery.requirements.length,
    contradictions: session.discovery.contradictions.length,
    questions: session.discovery.questions.length,
    validatedCoverage: true,
    metrics: session.metrics,
    discovery: session.discovery,
    plan: session.plan,
  }));
}
if (failures) process.exitCode = 1;
