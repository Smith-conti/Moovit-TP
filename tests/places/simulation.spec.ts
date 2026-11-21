import { test, expect } from "@playwright/test";
test("simula el vehículo por las calles: avance, pausa, reinicio y llegada", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto("/direcciones");
  await page
    .getByLabel("Origen", { exact: true })
    .selectOption({ label: "Mercado de San Pedro" });
  await page
    .getByLabel("Destino", { exact: true })
    .selectOption({ label: "Terminal Terrestre de Cusco" });
  await page.getByLabel("Fecha y hora de salida").fill("2026-11-20T08:00");
  await page.getByRole("button", { name: "Buscar viaje", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "54 min · 1 transbordo" }),
  ).toBeVisible();
  await page.clock.install();
  await page
    .getByRole("button", { name: "Simular recorrido", exact: true })
    .click();
  const vehicle = page.locator(".simulation-vehicle");
  await expect(vehicle).toBeAttached();
  const initial = await vehicle.getAttribute("style");
  await page.clock.runFor(1500);
  expect(await vehicle.getAttribute("style")).not.toBe(initial);
  await page
    .getByRole("button", { name: "Pausar recorrido", exact: true })
    .click();
  const paused = await vehicle.getAttribute("style");
  await page.locator(".map-shell").screenshot({ path: "test-results/simulation-map.png" });
  await page.clock.runFor(1500);
  expect(await vehicle.getAttribute("style")).toBe(paused);
  await page
    .getByRole("button", { name: "Continuar recorrido", exact: true })
    .click();
  await page.clock.runFor(1500);
  expect(await vehicle.getAttribute("style")).not.toBe(paused);
  await page
    .getByRole("button", { name: "Reiniciar recorrido", exact: true })
    .click();
  await expect(
    page.getByRole("progressbar", { name: "Progreso del recorrido simulado" }),
  ).toHaveAttribute("value", "0");
  await page.clock.runFor(46000);
  await expect(
    page.getByText("Llegaste al destino", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("progressbar")).toHaveAttribute("value", "100");
  await expect(
    page.locator('.leaflet-overlay-pane path[stroke-width="5"]'),
  ).toHaveCount(1);
  await page
    .getByRole("button", { name: "Finalizar acompañamiento", exact: true })
    .click();
  await expect(vehicle).toHaveCount(0);
  await page.getByRole("button", { name: "Simular recorrido", exact: true }).click();
  await expect(vehicle).toBeAttached();
  await page.getByRole("button", { name: /Opción 2/ }).click();
  await expect(vehicle).toHaveCount(0);
});
