import { test, expect } from "@playwright/test";

test("Paradas: pines, centrado desde la lista y zoom interactivo", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/paradas");
  const map = page.locator(".leaflet-container");
  await expect(page.locator(".stop-map-pin").first()).toBeVisible();
  const list = page.getByRole("list", { name: "Resultados de paradas" });
  await list
    .getByRole("button", { name: "Terminal Terrestre de Cusco", exact: true })
    .click();
  const pin = page.locator(
    '.stop-map-pin[title="Terminal Terrestre de Cusco"]',
  );
  await expect(pin).toHaveClass(/is-selected/);
  async function centered() {
    const bounds = await map.boundingBox();
    const marker = await pin.boundingBox();
    return (
      !!bounds &&
      !!marker &&
      Math.abs(marker.x + 17 - (bounds.x + bounds.width / 2)) < 3 &&
      Math.abs(marker.y + 40 - (bounds.y + bounds.height / 2)) < 3
    );
  }
  await expect.poll(centered).toBe(true);
  await expect(
    map.locator('img.leaflet-tile[src*="/17/"]').first(),
  ).toBeAttached();
  await map.hover();
  await page.mouse.wheel(0, -400);
  await expect(
    map.locator('img.leaflet-tile[src*="/18/"]').first(),
  ).toBeAttached();
  await expect(map).not.toHaveClass(/leaflet-zoom-anim/);
  // Selecting the same stop again must restore its position and close zoom.
  await list
    .getByRole("button", { name: "Terminal Terrestre de Cusco", exact: true })
    .click();
  await expect.poll(centered).toBe(true);
  await expect(
    map.locator('img.leaflet-tile[src*="/17/"]').first(),
  ).toBeAttached();
  await map.locator(".leaflet-control-zoom-out").click();
  await expect(map.locator('img.leaflet-tile[src*="/16/"]').first()).toBeAttached();
  const bounds = await map.boundingBox();
  if (!bounds) throw new Error("Mapa no visible");
  const pane = map.locator(".leaflet-map-pane");
  const moved = await pane.getAttribute("style");
  await page.mouse.move(
    bounds.x + bounds.width / 2,
    bounds.y + bounds.height / 2 + 80,
  );
  await page.mouse.down();
  await page.mouse.move(
    bounds.x + bounds.width / 2 + 100,
    bounds.y + bounds.height / 2 + 110,
    { steps: 10 },
  );
  await page.mouse.up();
  await expect.poll(() => pane.getAttribute("style")).not.toBe(moved);
});

test("Direcciones: oculta los marcadores de ubicaciones", async ({ page }) => {
  await page.goto("/direcciones");
  await expect(page.locator(".leaflet-container")).toBeVisible();
  await expect(page.locator(".leaflet-marker-icon")).toHaveCount(0);
  await expect(page.locator(".leaflet-overlay-pane circle")).toHaveCount(0);
});
