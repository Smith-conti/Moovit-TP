import { test, expect } from "@playwright/test";

test("publica manifiesto, iconos y un worker actualizable", async ({ request, page }) => {
  const manifestResponse = await request.get("/manifest.webmanifest");
  expect(manifestResponse.ok()).toBe(true);
  const manifest = await manifestResponse.json();
  expect(manifest).toMatchObject({ name: "Cusco Conecta", display: "standalone", start_url: "/direcciones", scope: "/" });
  for (const icon of manifest.icons) {
    const response = await request.get(icon.src);
    expect(response.ok()).toBe(true);
    const bytes = await response.body();
    expect(bytes.subarray(1, 4).toString()).toBe("PNG");
    const size = Number(icon.sizes.split("x")[0]);
    expect(bytes.readUInt32BE(16)).toBe(size);
    expect(bytes.readUInt32BE(20)).toBe(size);
  }
  const worker = await request.get("/sw.js");
  expect(worker.headers()["cache-control"]).toContain("no-store");
  expect(worker.headers()["service-worker-allowed"]).toBe("/");
  await page.goto("/direcciones");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
  await expect(page.getByLabel("Origen", { exact: true })).toBeVisible();
});

test("ofrece la instalación y oculta el botón después de instalar", async ({ page }) => {
  await page.goto("/lineas");
  await page.getByRole("button", { name: "Instalar aplicación", exact: true }).click();
  await page.evaluate(() => {
    const event = new Event("beforeinstallprompt", { cancelable: true });
    Object.assign(event, { prompt: async () => {}, userChoice: Promise.resolve({ outcome: "accepted" }) });
    window.dispatchEvent(event);
  });
  const dialog = page.getByRole("dialog", { name: "Instalar Cusco Conecta" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Instalar ahora", exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Instalar aplicación", exact: true })).toHaveCount(0);
});

test("muestra ayuda de instalación en iPhone", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1" });
  try {
    const page = await context.newPage();
    await page.goto("/lineas");
    await page.getByRole("button", { name: "Instalar aplicación", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Añadir a pantalla de inicio");
    await expect(dialog).toContainText("Safari");
    await page.screenshot({ path: test.info().outputPath("instalacion-iphone.png") });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
  } finally { await context.close(); }
});

test("presenta la pantalla sin conexión y recupera la navegación sin guardar cuentas ni viajes", async ({ page, context }) => {
  await page.goto("/direcciones");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  const cachedPaths = await page.evaluate(async () => {
    const keys = await caches.keys();
    const cache = await caches.open(keys.find((key) => key.startsWith("cusco-conecta-offline-"))!);
    return (await cache.keys()).map((request) => new URL(request.url).pathname).sort();
  });
  expect(cachedPaths).toEqual(["/icons/apple-touch-icon.png", "/icons/icon-192.png", "/icons/icon-512.png", "/offline.html"]);
  await context.setOffline(true);
  await page.goto("/lineas");
  await expect(page.getByRole("heading", { name: "Sin conexión", exact: true })).toBeVisible();
  await expect(page.locator("img")).toHaveJSProperty("naturalWidth", 192);
  await context.setOffline(false);
  await page.getByRole("link", { name: "Volver a intentar" }).click();
  await expect(page.getByLabel("Origen", { exact: true })).toBeVisible();
  await expect(page.locator(".leaflet-container")).toBeVisible();
});
