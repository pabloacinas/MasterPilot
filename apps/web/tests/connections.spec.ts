import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import type { ProviderProfile } from "@masterpilot/contracts";

const id = "17171717-1717-4717-8717-171717171717";
test("local connections let the user store a key, select model and connect GitHub", async ({
  page,
}) => {
  const profiles: ProviderProfile[] = [];
  let connected = false;
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    const method = route.request().method();
    if (url.pathname === "/api/providers" && method === "GET")
      return route.fulfill({ json: profiles });
    if (url.pathname === "/api/providers" && method === "POST") {
      const input = route.request().postDataJSON();
      expect(input.apiKey).toBe("test-fake-key");
      const { apiKey: _secret, ...safe } = input;
      profiles.push({ ...safe, id, configured: true, selected: true });
      return route.fulfill({ status: 201, json: profiles[0] });
    }
    if (url.pathname === "/api/providers/" + id + "/models")
      return route.fulfill({
        json: ["gemini-3.5-flash-lite", "gemini-flash-latest"],
      });
    if (url.pathname === "/api/providers/" + id + "/test")
      return route.fulfill({
        json: {
          ok: true,
          latencyMs: 45,
          usage: { inputTokens: 4, outputTokens: 2 },
        },
      });
    if (url.pathname === "/api/github/status")
      return route.fulfill({
        json: {
          connected,
          login: connected ? "test-user" : null,
          mode: connected ? "cli" : null,
        },
      });
    if (url.pathname === "/api/github/connect") {
      connected = true;
      return route.fulfill({
        json: { connected: true, login: "test-user", mode: "cli" },
      });
    }
    return route.fulfill({
      status: 404,
      json: { error: { code: "not_found" } },
    });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Conexiones y ajustes" }).click();
  await expect(
    page.getByRole("heading", { name: "Conexiones", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Nombre", { exact: true }).fill("Gemini experimental");
  const secret = page.getByLabel("Clave API");
  await expect(secret).toHaveAttribute("type", "password");
  await secret.fill("test-fake-key");
  await page.getByRole("button", { name: "Guardar proveedor" }).click();
  await expect(
    page.getByRole("heading", { name: /Gemini experimental/ }),
  ).toBeVisible();
  await expect(page.getByText("Proveedor guardado.")).toBeVisible();
  await expect(page.getByLabel("Clave API")).toHaveCount(0);
  await page.getByRole("button", { name: "Probar conexión" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Conexión correcta" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Conectar con GitHub CLI" }).click();
  await expect(
    page
      .getByRole("region", { name: "GitHub" })
      .getByText("Conectado como test-user", { exact: true }),
  ).toBeVisible();

  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    accessibility.violations.map((v) => ({
      id: v.id,
      targets: v.nodes.map((n) => n.target),
    })),
  ).toEqual([]);
  await page.screenshot({
    path: test.info().outputPath("connections.png"),
    fullPage: true,
  });
  await page.getByLabel("Tema", { exact: true }).selectOption("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.waitForTimeout(250); // Allow the theme color transition to finish.
  const darkAccessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    darkAccessibility.violations.map((v) => ({
      id: v.id,
      targets: v.nodes.map((n) => n.target),
    })),
  ).toEqual([]);
  await page.screenshot({
    path: test.info().outputPath("connections-dark.png"),
    fullPage: true,
  });
  await page.getByLabel("Tema", { exact: true }).selectOption("light");
  await page.getByRole("button", { name: "Editar" }).click();
  await page.getByRole("button", { name: "Consultar modelos" }).click();
  await expect(page.locator("#provider-model-options option")).toHaveCount(2);
  await expect(page.getByLabel("Clave API")).toHaveValue("");
});

test("AI discovery preserves a contradiction and then displays a clarified plan", async ({
  page,
}) => {
  const profile = {
    id,
    name: "Gemini test",
    kind: "gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    model: "gemini-3.5-flash-lite",
    billing: "free",
    configured: true,
    selected: true,
  };
  const sessionId = "22222222-2222-4222-8222-222222222222";
  const idea = { idea: "Reservas", context: "", locale: "es" };
  const base = {
    id: sessionId,
    idea,
    status: "ready",
    discovery: null,
    plan: null,
    metrics: [],
    lastError: null,
    clarifications: [],
  };
  const discovery = {
    requirements: [
      {
        id: "R-01",
        description: "Solicitar hora alternativa",
        mandatory: true,
        source: "idea",
      },
    ],
    contradictions: [
      {
        first: "Confirmación automática",
        second: "Aceptación expresa",
        question: "¿Qué regla prevalece?",
      },
    ],
    questions: [],
    assumptions: [],
  };
  let advances = 0;
  const history: { answer: string; at: string }[] = [];
  let current: any = base;
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url()).pathname;
    if (url === "/api/providers") return route.fulfill({ json: [profile] });
    if (url === "/api/ai/sessions" && route.request().method() === "GET")
      return route.fulfill({ json: advances ? [current] : [] });
    if (url === "/api/ai/sessions")
      return route.fulfill({ status: 201, json: base });
    if (url.endsWith("/clarify")) {
      history.push({
        answer: route.request().postDataJSON().answer,
        at: "2026-12-22T22:00:00Z",
      });
      current = { ...base, clarifications: history };
      return route.fulfill({ json: current });
    }
    if (url.endsWith("/advance")) {
      advances++;
      current =
        advances === 1
          ? {
              ...base,
              status: "paused",
              discovery,
              lastError: "clarification_required",
            }
          : advances === 2
            ? {
                ...base,
                clarifications: history,
                discovery: { ...discovery, contradictions: [] },
              }
            : {
                ...base,
                clarifications: history,
                status: "complete",
                discovery: { ...discovery, contradictions: [] },
                plan: {
                  architecture: [
                    { component: "Backend", rationale: "Gestionar reservas" },
                  ],
                  tasks: [
                    {
                      id: "T-01",
                      description: "Implementar aceptación",
                      requirementIds: ["R-01"],
                      dependsOn: [],
                    },
                  ],
                  tests: [
                    {
                      id: "P-01",
                      requirementId: "R-01",
                      criterion: "Nunca confirmar sin aceptación",
                    },
                  ],
                  unresolved: [],
                },
              };
      return route.fulfill({ json: current });
    }
    return route.fulfill({
      status: 404,
      json: { error: { code: "not_found" } },
    });
  });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Asistente de IA", exact: true })
    .click();
  await page.getByLabel("¿Qué quieres crear?").fill("Reservas");
  await page
    .getByLabel("Contexto y restricciones (opcional)")
    .fill("Test context");
  await page.getByRole("button", { name: "Cambiar proveedor" }).click();
  await page
    .getByRole("button", { name: "Asistente de IA", exact: true })
    .click();
  await expect(
    page.getByLabel("Contexto y restricciones (opcional)"),
  ).toHaveValue("Test context");
  await page.getByRole("button", { name: "Analizar idea" }).click();
  await expect(page.getByText("¿Qué regla prevalece?")).toBeVisible();
  await page.getByRole("button", { name: "Resolver contradicción" }).click();
  await expect(
    page.getByLabel("Aclarar o corregir una decisión"),
  ).toBeFocused();
  await expect(page.getByLabel("Aclarar o corregir una decisión")).toHaveValue(
    "¿Qué regla prevalece?\n",
  );
  await expect(
    page.getByRole("button", { name: "Generar plan provisional" }),
  ).toHaveCount(0);
  await page
    .getByLabel("Aclarar o corregir una decisión")
    .fill("Aceptar expresamente");
  await page.getByRole("button", { name: "Actualizar descubrimiento" }).click();
  await page.getByRole("button", { name: "Generar plan provisional" }).click();
  await expect(
    page.getByRole("heading", { name: "Plan provisional" }),
  ).toBeVisible();
  await page.getByText("Historial de aclaraciones (1)").click();
  await expect(
    page.getByText("Aceptar expresamente", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Nunca confirmar sin aceptación")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: test.info().outputPath("ai-plan.png"),
    fullPage: true,
  });
});
