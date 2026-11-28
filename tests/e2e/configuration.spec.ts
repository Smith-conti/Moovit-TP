import { test, expect } from "@playwright/test";
test("permite consultar la red pública sin configurar Supabase", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Buscar rutas", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Origen", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".leaflet-container")).toBeVisible();
  await page.screenshot({
    path: "test-results/inicio-desktop.png",
    fullPage: true,
  });
  await page.getByRole("link", { name: "Líneas", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Líneas de Cusco", exact: true }),
  ).toBeVisible();
});

test("mantiene la navegación usable en móvil", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".leaflet-container")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Direcciones", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/inicio-mobile.png",
    fullPage: true,
  });
});
