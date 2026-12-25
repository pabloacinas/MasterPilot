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
    if (url.pathname === "/api/providers/check") {
      const input = route.request().postDataJSON();
      if (input.apiKey === "invalid-key")
        return route.fulfill({
          status: 400,
          json: { error: { code: "authorization_required" } },
        });
      if (input.id) expect(input.apiKey).toBeUndefined();
      else expect(input.apiKey).toBe("test-fake-key");
      return route.fulfill({
        json: ["gemini-3.5-flash-lite", "gemini-flash-latest"],
      });
    }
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
  await secret.fill("invalid-key");
  await page.getByRole("button", { name: "Probar conexión" }).click();
  await expect(page.getByRole("alert")).toContainText("Comprueba la clave");
  await secret.fill("test-fake-key");
  await page.getByRole("button", { name: "Probar conexión" }).click();
  await expect(page.getByRole("status")).toContainText("Conexión correcta");
  await page
    .getByLabel("Modelo", { exact: true })
    .selectOption("gemini-flash-latest");
  const catalogAccessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(catalogAccessibility.violations).toEqual([]);
  await page.screenshot({
    path: test.info().outputPath("catalog.png"),
    fullPage: true,
  });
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
  await expect(page.getByLabel("Clave API")).toHaveValue("");
  await page.getByRole("button", { name: "Cancelar" }).click();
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
  await expect(
    page.getByText("gemini-flash-latest", { exact: true }),
  ).toBeVisible();
});
