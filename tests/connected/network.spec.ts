import { test, expect } from "@playwright/test";
test("RF-03 y RF-04: consulta las llegadas, alertas y horarios en Supabase", async ({
  page,
  request,
}) => {
  const service = await request.get("/api/service");
  expect(service.ok()).toBe(true);
  const snapshot = await service.json();
  expect(Array.isArray(snapshot.arrivals)).toBe(true);
  expect(Array.isArray(snapshot.alerts)).toBe(true);
  await page.goto("/paradas");
  await expect(
    page.getByRole("heading", { name: "Paradas y lugares de Cusco" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Próximas llegadas" }),
  ).toBeVisible();
  await expect(
    page.getByText("Horario completo de esta parada", { exact: true }),
  ).toBeVisible();
});
test("consulta la red y exige sesión para favoritos y administración", async ({
  page,
  request,
}) => {
  const lines = await request.get("/api/lines");
  expect(lines.ok()).toBe(true);
  const body = await lines.json();
  expect(body.total).toBeGreaterThanOrEqual(3);
  expect((await request.get("/api/favorites")).status()).toBe(401);
  expect((await request.get("/api/admin/lines")).status()).toBe(401);
  await page.goto("/lineas");
  await expect(
    page.getByRole("heading", { name: "Líneas de Cusco" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Guardar favorito", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole("heading", { name: "Bienvenido de nuevo" }),
  ).toBeVisible();
  await page.screenshot({
    path: "test-results/login-connected.png",
    fullPage: true,
  });
});
test("planifica un transbordo con datos conectados y muestra el resultado", async ({
  page,
  request,
}) => {
  const stops = await (await request.get("/api/stops")).json();
  test.skip(
    !stops.data?.some(
      (s: { name: string }) => s.name === "Mercado de San Pedro",
    ),
    "Aplica 202611200003_cusco_places.sql para probar los lugares y trazados actualizados.",
  );
  await page.route("https://*.tile.openstreetmap.org/**", (route) =>
    route.abort(),
  );
  await page.goto("/direcciones");
  await page
    .getByLabel("Origen", { exact: true })
    .selectOption({ label: "Mercado de San Pedro" });
  await page
    .getByLabel("Destino", { exact: true })
    .selectOption({ label: "Terminal Terrestre de Cusco" });
  await page.getByLabel("Fecha y hora de salida").fill("2026-11-20T08:00");
  await page.getByRole("button", { name: "Buscar viaje", exact: true }).click();
  await expect(page.getByRole("heading", { name: /54 min/ })).toBeVisible();
  await expect(
    page.getByText("Llegada estimada: 08:54 · Incluye espera"),
  ).toBeVisible();
  await expect(
    page.locator('.leaflet-overlay-pane path[stroke-width="5"]'),
  ).toHaveCount(2);
  await page.screenshot({
    path: "test-results/cusco-street-route.png",
    fullPage: true,
  });
});
