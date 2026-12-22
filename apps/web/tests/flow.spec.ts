import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { unzipSync, strFromU8 } from "fflate";

async function verify(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    result.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => n.target),
    })),
  ).toEqual([]);
  await page.screenshot({
    path: test.info().outputPath(name + ".png"),
    fullPage: true,
  });
}

test("idea, adaptive interview, review, revision, export and reload", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));
  await page.route("**/api/github/status",route=>route.fulfill({json:{connected:false,login:null,mode:null}}));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "¿Qué quieres crear?" }),
  ).toBeVisible();
  await verify(page, "01-idea");
  await page.getByRole("button", { name: /Usar ejemplo/ }).click();
  await page.getByRole("button", { name: "Empezar descubrimiento" }).click();
  await expect(
    page.getByRole("heading", { name: "¿Quién utilizará tu proyecto?" }),
  ).toBeVisible();
  await verify(page, "02-interview");
  await page.getByLabel("Mis clientes o el público").check();
  await page.getByRole("button", { name: "Guardar y continuar" }).click();
  await page
    .getByLabel("Tu respuesta", { exact: true })
    .fill("Elegir fecha, reservar mesa y recibir confirmación.");
  await page.getByRole("button", { name: "Guardar y continuar" }).click();
  await page.getByLabel("Ofrecer otra hora", { exact: true }).check();
  await page.getByRole("button", { name: "Guardar y continuar" }).click();
  await expect(
    page.getByRole("heading", {
      name: "¿Hay que aceptar expresamente el horario alternativo?",
    }),
  ).toBeVisible();
  await page.getByLabel("Sí, solo confirmar tras su aceptación").check();
  await page.getByRole("button", { name: "Guardar y continuar" }).click();
  await page.reload();
  await expect(
    page.getByRole("heading", {
      name: "¿Quién puede ver o modificar la información?",
    }),
  ).toBeVisible();
  for (let i = 0; i < 10; i++) {
    if (
      await page.getByRole("heading", { name: "Revisa tu encargo" }).isVisible()
    )
      break;
    await page.getByRole("button", { name: "Ver recomendación" }).click();
    await page.getByRole("button", { name: "Aceptar recomendación" }).click();
  }
  await expect(
    page.getByRole("heading", { name: "Revisa tu encargo" }),
  ).toBeVisible();
  await verify(page, "03-review");
  await page.getByRole("button", { name: "Editar Qué debe hacer" }).click();
  await page
    .getByLabel("Tu respuesta", { exact: true })
    .fill("Reservar una mesa, confirmar y cancelar cuando sea necesario.");
  await page.getByRole("button", { name: "Guardar y continuar" }).click();
  await expect(
    page.getByText(
      "Reservar una mesa, confirmar y cancelar cuando sea necesario.",
    ),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Aprobar y preparar entrega" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Listo para implementar" }),
  ).toBeVisible();
  await verify(page, "04-delivery");
  const selector = page.getByLabel("Archivo que quieres ver");
  if (await selector.isVisible()) await selector.selectOption("TESTING.md");
  else
    await page
      .getByRole("button", { name: "Pruebas de aceptación", exact: true })
      .click();
  await expect(
    page.getByRole("button", { name: "Descargar TESTING.md" }),
  ).toBeVisible();
  const individual = page.waitForEvent("download");
  await page.getByRole("button", { name: "Descargar TESTING.md" }).click();
  expect((await individual).suggestedFilename()).toBe("TESTING.md");
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Descargar paquete" }).click();
  const file = await downloading;
  expect(file.suggestedFilename()).toBe("masterpilot-encargo.zip");
  const zipped = unzipSync(await readFile((await file.path()) as string));
  expect(Object.keys(zipped)).toContain("PROMPT.md");
  expect(strFromU8(zipped["SPEC.md"])).toContain(
    "cancelar cuando sea necesario",
  );
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Listo para implementar" }),
  ).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test("keyboard navigation and blank-response feedback", async ({ page }) => {
  await page.route("**/api/github/status",route=>route.fulfill({json:{connected:false,login:null,mode:null}}));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "¿Qué quieres crear?" })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Ir al contenido" }),
  ).toBeFocused();
  await page.getByLabel("Describe tu idea").fill("   ");
  await page.getByRole("button", { name: "Empezar descubrimiento" }).click();
  await expect(page.getByRole("alert")).toContainText("Describe tu idea");
});

test("drafts survive reload and selection keeps free details", async ({
  page,
}) => {
  await page.route("**/api/github/status",route=>route.fulfill({json:{connected:false,login:null,mode:null}}));
  await page.goto("/");
  await page.getByLabel("Describe tu idea").fill("Aplicación para mi equipo");
  await page.reload();
  await expect(page.getByLabel("Describe tu idea")).toHaveValue(
    "Aplicación para mi equipo",
  );
  await page.getByRole("button", { name: "Empezar descubrimiento" }).click();
  await page.getByLabel("Un equipo pequeño").check();
  await page
    .getByRole("button", { name: "Añadir detalles o cambiar la respuesta" })
    .click();
  await page
    .getByLabel("Tu respuesta o más detalles")
    .fill("Cinco personas desde el móvil");
  await page.reload();
  await expect(page.getByLabel("Un equipo pequeño")).toBeChecked();
  await expect(page.getByLabel("Tu respuesta o más detalles")).toHaveValue(
    "Cinco personas desde el móvil",
  );
  await page.getByRole("button", { name: "Guardar y continuar" }).click();
  await page.getByRole("button", { name: "Revisar decisión anterior" }).click();
  await expect(page.getByLabel("Un equipo pequeño")).toBeChecked();
  await expect(page.getByLabel("Tu respuesta o más detalles")).toHaveValue(
    "Cinco personas desde el móvil",
  );
});
