import { test, expect } from "@playwright/test";
test("explica cómo configurar Supabase sin romper la navegación", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Tu próximo viaje/ }),
  ).toBeVisible();
  await expect(
    page.getByText("Configura Supabase para consultar la red."),
  ).toBeVisible();
  await page.screenshot({
    path: "test-results/inicio-desktop.png",
    fullPage: true,
  });
  await page.getByRole("link", { name: "Líneas", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Líneas", exact: true }),
  ).toBeVisible();
});

test("mantiene la navegación usable en móvil", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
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
