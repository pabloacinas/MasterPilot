import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { unzipSync, strFromU8 } from "fflate";
import { readFile } from "node:fs/promises";

const profile = {
  id: "17171717-1717-4717-8717-171717171717",
  selected: true,
  name: "Estudio de prueba",
  billing: "free",
};
test.beforeEach(async ({ page }) => {
  await page.route("**/api/**", (route) => {
    const url = new URL(route.request().url()).pathname;
    if (url === "/api/providers") return route.fulfill({ json: [profile] });
    if (url === "/api/ai/sessions") return route.fulfill({ json: [] });
    if (url === "/api/github/status")
      return route.fulfill({ json: { connected: false } });
    return route.fulfill({
      status: 404,
      json: { error: { code: "not_found" } },
    });
  });
});
test("conversation starts at home and carries the selected answer to the ZIP", async ({
  page,
}) => {
  const turn = {
    prompt: "¿Cómo quieres participar en la partida?",
    options: [
      { label: "En equipo", effect: "Cooperar para sobrevivir" },
      { label: "Solo", effect: "Batir tu récord" },
    ],
    recommended: 0,
    reason: "Tus seguidores podrán ayudarte.",
  };
  const brief = {
    summary: "Supervivencia por oleadas",
    goal: "Sobrevivir",
    audience: "Seguidores",
    example: "Una oleada",
    decisions: [],
    sketch: [],
    constraints: [],
    excluded: [],
    question: turn,
  };
  const project: any = {
    id: "demo",
    title: "Juego",
    metrics: [],
    idea: { idea: "Juego de zombis", locale: "es" },
    studio: null,
  };
  const studio: any = { revision: 0, events: [], turns: [], brief };
  const files = { "SPEC.md": "", "PROMPT.md": "Juego de zombis" };
  await page.route("**/api/ai/sessions**", async (route) => {
    const req = route.request(),
      url = new URL(req.url()).pathname;
    if (req.method() === "GET")
      return route.fulfill({ json: url.endsWith("sessions") ? [] : files });
    const data = req.postDataJSON();
    if (url.endsWith("turn")) {
      expect(data.revision).toBe(studio.revision++);
      if (data.action === "answer") {
        expect(data.answer).toBe("En equipo\nCon mi hermano");
        files["SPEC.md"] = data.answer;
        studio.turns.push({
          answer: data.answer,
          previous: { question: turn },
        });
        studio.brief = {
          ...brief,
          question: null,
          summary: "Cooperativo con mi hermano",
        };
      } else if (data.action === "prepare") studio.pending = "implementation";
      else if (
        data.action === "continue" &&
        studio.pending === "implementation"
      )
        studio.pending = "review";
      else if (data.action === "continue") {
        studio.pending = null;
        studio.review = { assessment: "Cobertura comprobada", findings: [] };
      }
      project.studio = studio;
    }
    if (url.endsWith("approve")) project.approvedSnapshotId = "approved";
    return route.fulfill({ json: project });
  });
  await page.goto("/");
  await page.getByLabel("Tu idea").fill("Juego de zombis");
  await page.getByRole("button", { name: "Empezar" }).click();
  await expect(page.getByText("Recomendada", { exact: true })).toHaveCount(1);
  await page.getByLabel("Escribe tu respuesta").fill("Con mi hermano");
  await page.getByRole("radio").first().check();
  await expect(page.getByRole("heading", { name: turn.prompt })).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath("question.png"),
    fullPage: true,
  });
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(audit.violations.map((v) => v.id)).toEqual([]);
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByText("Cooperativo con mi hermano")).toBeVisible();
  await page
    .getByRole("button", { name: "Preparar y revisar el encargo" })
    .click();
  await page.getByRole("button", { name: "Aprobar encargo" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Descargar ZIP" }).click();
  const zip = unzipSync(await readFile(await (await download).path()));
  expect(strFromU8(zip["SPEC.md"])).toContain("Con mi hermano");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("idea survives reload, keyboard and settings navigation", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Tu idea").fill("Reservas de mesa");
  await page.reload();
  await page
    .getByRole("button", { name: "Conexiones y ajustes" })
    .press("Enter");
  await page.getByText("Volver a la conversación").click();
  await expect(page.getByLabel("Tu idea")).toHaveValue("Reservas de mesa");
  await page.screenshot({
    path: test.info().outputPath("home.png"),
    fullPage: true,
  });
});
test("without provider there is no deterministic delivery", async ({
  page,
}) => {
  await page.route("**/api/providers", (route) => route.fulfill({ json: [] }));
  await page.goto("/");
  await page.getByLabel("Tu idea").fill("Mi juego");
  await expect(page.getByText("Configurar proveedor")).toBeVisible();
  await expect(page.getByRole("button", { name: "Empezar" })).toBeDisabled();
  await expect(page.getByText("Aprobar encargo")).toHaveCount(0);
});

test("resuming Opus runs the remaining sections under one confirmation", async ({
  page,
}) => {
  const title = "Juego en pausa";
  const studio = {
    revision: 9,
    events: [],
    turns: [],
    pending: "blueprint",
    planningDraft: { step: "blueprint", next: 1, fields: {} },
    brief: {
      summary: "Supervivencia por oleadas",
      goal: "Sobrevivir",
      audience: "Seguidores",
      example: "Una oleada",
      decisions: [],
      sketch: [],
      constraints: [],
      excluded: [],
      question: null,
    },
  };
  const project = {
    id: "paused",
    title,
    metrics: [],
    idea: { idea: title, locale: "es" },
    studio,
    lastError: "provider_output_truncated",
  };
  const pendingStages = [
    "blueprint",
    "implementation",
    "implementation",
    "implementation",
    "review",
    null,
  ];
  let calls = 0;
  await page.route("**/api/providers", (route) =>
    route.fulfill({
      json: [
        {
          ...profile,
          kind: "openai-compatible",
          model: "claude-opus-5-6",
          baseUrl: "https://api.apimart.ai/v1",
          billing: "credits",
        },
      ],
    }),
  );
  await page.route("**/api/ai/sessions**", async (route) => {
    const url = new URL(route.request().url()).pathname;
    if (url.endsWith("/sessions")) return route.fulfill({ json: [project] });
    if (url.endsWith("/preview"))
      return route.fulfill({ json: { "SPEC.md": title } });
    const data = route.request().postDataJSON();
    expect(data).toMatchObject({
      action: "continue",
      revision: 9 + calls,
      allowCredits: true,
    });
    const pending = pendingStages[calls++];
    return route.fulfill({
      json: {
        ...project,
        lastError: null,
        studio: {
          ...studio,
          revision: 9 + calls,
          pending,
          review:
            pending === null
              ? { assessment: "Cobertura comprobada", findings: [] }
              : undefined,
        },
      },
    });
  });
  await page.goto("/");
  await page.getByRole("button", { name: new RegExp(title) }).click();
  const confirmation = page.waitForEvent("dialog");
  const resume = page.getByRole("button", { name: "Retomar proyecto" }).click();
  const dialog = await confirmation;
  expect(dialog.message()).toContain("puede consumir créditos");
  await dialog.accept();
  await resume;
  await expect(
    page.getByRole("button", { name: "Aprobar encargo" }),
  ).toBeVisible();
  expect(calls).toBe(6);
});
