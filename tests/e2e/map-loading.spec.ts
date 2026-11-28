import { test, expect } from "@playwright/test";
const image = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=", "base64");

test("entrega el JavaScript al origen LAN configurado y rechaza otros orígenes", async ({ request }) => {
  const home = await request.get("/");
  const script = (await home.text()).match(/src="(\/_next\/[^"?]+)/)?.[1];
  expect(script).toBeTruthy();
  const allowed = await request.get(script!, { headers: { Origin: "http://192.168.0.218:3000" } });
  expect(allowed.status()).toBe(200);
  const rejected = await request.get(script!, { headers: { Origin: "https://untrusted.example.test" } });
  expect(rejected.status()).toBe(403);
});

test("deja de esperar si el servidor principal no responde", async ({ page }) => {
  await page.route("https://tile.openstreetmap.org/**", () => undefined);
  await page.route("https://a.tile.openstreetmap.fr/**", (route) => route.fulfill({ contentType: "image/png", body: image }));
  await page.goto("/");
  await expect(page.locator('.leaflet-tile[src*="openstreetmap.fr"]').first()).toBeVisible({ timeout: 12000 });
  await expect(page.locator(".map-tile-notice")).toHaveCount(0);
});

test("usa cartografía alternativa si falla el servidor principal", async ({ page }) => {
  await page.route("https://tile.openstreetmap.org/**", (route) => route.abort("failed"));
  await page.route("https://a.tile.openstreetmap.fr/**", (route) => route.fulfill({ contentType: "image/png", body: image }));
  await page.goto("/");
  await expect(page.locator('.leaflet-tile[src*="openstreetmap.fr"]').first()).toBeVisible();
  await expect(page.locator(".map-tile-notice")).toHaveCount(0);
  await expect(page.locator(".leaflet-control-attribution")).toContainText("OSM France");
  await page.getByLabel("Origen", { exact: true }).selectOption({ label: "Hospital Regional" });
  await page.getByLabel("Destino", { exact: true }).selectOption({ label: "Universidad Andina" });
  await page.getByLabel("Fecha y hora de salida").fill("2026-11-25T08:00");
  await page.getByRole("button", { name: "Buscar viaje", exact: true }).click();
  await expect(page.locator("path.journey-route").first()).toBeVisible();
});

test("permite reintentar cuando fallan ambos servidores sin quedarse cargando", async ({ page }) => {
  await page.route(/https:\/\/(tile\.openstreetmap\.org|a\.tile\.openstreetmap\.fr)\//, (route) => route.abort("failed"));
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Reintentar mapa", exact: true })).toBeVisible();
  await expect(page.locator(".map-tile-notice")).toContainText("No se pudo cargar la cartografía");
  await page.unrouteAll({ behavior: "wait" });
  await page.route("https://tile.openstreetmap.org/**", (route) => route.fulfill({ contentType: "image/png", body: image }));
  await page.getByRole("button", { name: "Reintentar mapa", exact: true }).click();
  await expect(page.locator(".map-tile-notice")).toHaveCount(0);
  expect(await page.locator(".leaflet-tile").evaluateAll((tiles) => tiles.every((tile) => (tile as HTMLImageElement).naturalWidth > 0))).toBe(true);
});
