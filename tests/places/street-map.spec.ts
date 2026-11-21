import { test, expect } from "@playwright/test";
test("usa lugares de Cusco y dibuja un único trazado vial para la ruta óptima", async ({
  page,
}) => {
  await page.goto("/direcciones");
  await expect(
    page
      .getByLabel("Origen", { exact: true })
      .getByRole("option", { name: "Mercado de San Pedro", exact: true }),
  ).toHaveCount(1);
  await expect(
    page.getByLabel("Destino", { exact: true }).getByRole("option", {
      name: "Terminal Terrestre de Cusco",
      exact: true,
    }),
  ).toHaveCount(1);
  const options = await page
    .getByLabel("Origen", { exact: true })
    .locator("option")
    .allTextContents();
  expect(options.some((s) => /demo/i.test(s))).toBe(false);
  await page
    .getByLabel("Origen", { exact: true })
    .selectOption({ label: "Mercado de San Pedro" });
  await page
    .getByLabel("Destino", { exact: true })
    .selectOption({ label: "Terminal Terrestre de Cusco" });
  await page.getByLabel("Fecha y hora de salida").fill("2026-11-20T08:00");
  const planned = page.waitForResponse(
    (r) => r.url().endsWith("/api/planner") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Buscar viaje", exact: true }).click();
  const response = await planned;
  expect(response.ok()).toBe(true);
  const { journey } = await response.json();
  expect(journey.legs).toHaveLength(2);
  expect(
    journey.legs.every(
      (l: { roadGeometry?: { coordinates: number[][][] } }) =>
        l.roadGeometry && l.roadGeometry.coordinates.flat().length > 10,
    ),
  ).toBe(true);
  await expect(
    page.getByRole("heading", { name: "54 min · 1 transbordo" }),
  ).toBeVisible();
  const paths = page.locator('.leaflet-overlay-pane path[stroke-width="5"]');
  await expect(paths).toHaveCount(1);
  await expect(paths).toHaveAttribute("stroke", "#0f766e");
  const geometry = await paths.getAttribute("d");
  expect((geometry?.match(/L/g) ?? []).length).toBeGreaterThan(10);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  await page.waitForFunction(() => {
    const images = Array.from(
      document.querySelectorAll<HTMLImageElement>(".leaflet-tile"),
    );
    return images.length > 0 && images.every((image) => image.complete);
  });
  await page.screenshot({
    path: "test-results/cusco-streets-desktop.png",
    fullPage: true,
    animations: "disabled",
  });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  await page.screenshot({
    path: "test-results/cusco-streets-mobile.png",
    fullPage: true,
    animations: "disabled",
  });
});
