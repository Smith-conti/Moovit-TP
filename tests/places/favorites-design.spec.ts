import { test, expect } from "@playwright/test";
import { buildCuscoNetwork } from "../../src/features/network/cusco-network";

test("presenta favoritos vacíos y tarjetas filtrables en escritorio y móvil", async ({ page }) => {
  const network = buildCuscoNetwork();
  const lines = network.lines.slice(0, 2);
  const stop = network.stops[0];
  await page.goto("/favoritos");
  const saved = page.getByRole("region", { name: "Favoritos de este navegador" });
  await expect(saved.getByRole("heading", { name: "Aún no guardaste favoritos" })).toBeVisible();
  await expect(saved.getByRole("link", { name: "Explorar líneas" })).toBeVisible();
  await page.evaluate((ids) => { localStorage.setItem("cusco-conecta:reference-favorites:v1", JSON.stringify(ids)); window.dispatchEvent(new Event("cusco-reference-favorites")); }, [...lines.map((line) => line.id), stop.id]);
  await expect(saved.locator("article")).toHaveCount(3);
  await expect(saved.getByText("3 guardados", { exact: true })).toBeVisible();
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: test.info().outputPath(`favoritos-${width}.png`), fullPage: true, caret: "initial" });
  }
  await saved.getByRole("button", { name: /^Líneas/ }).click();
  await expect(saved.locator("article")).toHaveCount(2);
  await saved.getByRole("button", { name: /^Paraderos/ }).click();
  await expect(saved.locator("article")).toHaveCount(1);
  await saved.getByRole("button", { name: "Quitar favorito", exact: true }).click();
  await expect(saved.getByRole("status")).toContainText("No tienes paraderos guardados");
  await saved.getByRole("button", { name: /^Todos/ }).click();
  await expect(saved.locator("article")).toHaveCount(2);
  await page.reload();
  await expect(saved.locator("article")).toHaveCount(2);
  await page.goto("/login");
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
  await expect(page).toHaveURL(/\/favoritos$/);
  await expect(saved.locator("article")).toHaveCount(2);
  await expect(page.getByRole("heading", { name: "Favoritos de tu cuenta", exact: true })).toBeVisible();
  await page.getByText("Cuenta y sesión", { exact: true }).click();
  await expect(page.getByRole("main").getByRole("button", { name: "Cerrar sesión", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
