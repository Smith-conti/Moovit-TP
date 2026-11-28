import { test, expect } from "@playwright/test";
import { buildCuscoNetwork } from "../../src/features/network/cusco-network";
import type { Journey } from "../../src/domain/routing/planner";
const network = buildCuscoNetwork();

test("las líneas abren ambos sentidos en azul y rojo y permiten enfocar una parada", async ({ page }) => {
  await page.goto("/lineas/RTU-23");
  await expect(page.getByRole("heading", { name: "Batman", exact: true })).toBeVisible();
  await expect(page.locator("path.journey-route")).toHaveCount(2);
  await expect(page.locator('path.journey-route[stroke="#2563eb"]')).toHaveCount(1);
  await expect(page.locator('path.journey-route[stroke="#dc2626"]')).toHaveCount(1);
  await expect(page.locator(".journey-endpoint, .stop-map-pin")).toHaveCount(0);
  const direction = page.getByLabel("Sentido del recorrido", { exact: true });
  const down = await direction.locator("option").filter({ hasText: /^Bajada/ }).getAttribute("value");
  const up = await direction.locator("option").filter({ hasText: /^Subida/ }).getAttribute("value");
  await direction.selectOption(down!);
  await expect(page.locator("path.journey-route")).toHaveCount(1);
  await expect(page.locator("path.journey-route")).toHaveAttribute("stroke", "#2563eb");
  await page.getByRole("list", { name: "Paradas de bajada" }).getByRole("button").nth(5).click();
  await expect(page.locator(".stop-map-pin")).toHaveCount(1);
  await direction.selectOption(up!);
  await expect(page.locator("path.journey-route")).toHaveAttribute("stroke", "#dc2626");
  await expect(page.locator(".stop-map-pin")).toHaveCount(0);
  await direction.selectOption("all");
  await expect(page.locator("path.journey-route")).toHaveCount(2);
  await page.getByRole("region", { name: "Mapa de transporte" }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/routes/linea-dos-sentidos.png", fullPage: false });
});

test("agrupa los paraderos y muestra sus puntos al seleccionar una línea y sentido", async ({ page }) => {
  await page.goto("/paradas");
  const choices = page.getByRole("list", { name: "Resultados de paradas" }).getByRole("button");
  const names = await choices.allTextContents();
  expect(new Set(names).size).toBe(names.length);
  expect(names.length).toBeGreaterThan(250);
  await page.getByLabel("Buscar parada", { exact: true }).fill("aeropuerto");
  await expect(choices).toHaveCount(1);
  await choices.first().click();
  const points = page.getByLabel("Punto por línea y sentido", { exact: true });
  const count = await points.locator("option").count() - 1;
  expect(count).toBeGreaterThan(1);
  await expect(page.locator(".stop-map-pin")).toHaveCount(count);
  await points.selectOption({ index: 1 });
  await expect(page.locator(".stop-map-pin")).toHaveCount(1);
  await expect(page.getByRole("region", { name: "Detalle de parada" }).getByRole("link", { name: "Ver fuente del mapa", exact: true })).toBeVisible();
  await page.getByRole("region", { name: "Mapa de transporte" }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/routes/paradas-agrupadas.png", fullPage: false });
  await page.getByLabel("Buscar parada", { exact: true }).fill("paradero inexistente");
  await expect(choices).toHaveCount(0);
  await expect(page.locator(".stop-map-pin")).toHaveCount(0);
});

test("dibuja el viaje seleccionado y actualiza el mapa al cambiar de alternativa", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".leaflet-container")).toBeVisible();
  await expect(page.locator(".stop-map-pin, .journey-endpoint")).toHaveCount(0);
  await page.getByLabel("Origen", { exact: true }).selectOption({ label: "Hospital Regional" });
  await page.getByLabel("Destino", { exact: true }).selectOption({ label: "Universidad Andina" });
  await page.getByLabel("Fecha y hora de salida").fill("2026-11-25T08:00");
  await page.getByRole("button", { name: "Buscar viaje", exact: true }).click();
  await expect(page.locator("path.journey-route").first()).toBeVisible();
  await expect(page.locator(".stop-map-pin")).toHaveCount(0);
  await expect(page.locator(".journey-endpoint")).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Origen: Hospital Regional", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Destino: Universidad Andina", exact: true })).toBeVisible();
  const before = await page.locator("path.journey-route").first().getAttribute("d");
  const choices = page.locator(".option-card");
  if (await choices.count() > 1) {
    await choices.nth(1).click();
    await expect(page.locator("path.journey-route").first()).toBeVisible();
    const after = await page.locator("path.journey-route").first().getAttribute("d");
    expect(after).not.toBe(before);
  }
  await page.getByRole("region", { name: "Mapa de transporte" }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/routes/mapa-recorrido.png", fullPage: false });
  await page.getByRole("button", { name: "Limpiar selección", exact: true }).click();
  await expect(page.locator(".stop-map-pin, .journey-endpoint, path.journey-route")).toHaveCount(0);
});

test("filtra desde cualquiera de los campos, distingue transbordos y permite limpiar la selección", async ({ page }) => {
  await page.goto("/");
  const origin = page.getByLabel("Origen", { exact: true });
  const destination = page.getByLabel("Destino", { exact: true });
  const total = await origin.locator("option").count();
  // Vallecito is a terminal arrival in the published network, with no onward
  // boarding occurrence. Its incoming routes must not become outgoing routes.
  await origin.selectOption({ label: "Vallecito" });
  await expect(destination.getByText("No hay paraderos conectados", { exact: true })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Buscar viaje", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Limpiar selección", exact: true }).click();
  await expect(destination.locator("option")).toHaveCount(total);
  await destination.selectOption({ label: "Vallecito" });
  await expect(origin.locator("option").filter({ hasText: /^Vallecito$/ })).toHaveCount(0);
  await expect(origin.locator("option").filter({ hasText: /^Garcilazo$/ })).toHaveCount(0);
  await expect(origin.locator('optgroup[label="Viaje directo"] option').filter({ hasText: /^Almudena$/ })).toHaveCount(1);
  await expect(origin.locator('optgroup[label="Con transbordo"] option').first()).toHaveCount(1);
  await origin.selectOption({ label: "Almudena" });
  await page.getByLabel("Fecha y hora de salida").fill("2026-11-24T23:00");
  await page.getByRole("button", { name: "Buscar viaje", exact: true }).click();
  await expect(page.getByText("Hay conexión entre estos paraderos, pero no hay servicio disponible para la fecha y hora elegidas. Prueba otro horario.", { exact: true })).toBeVisible();
  await destination.selectOption("");
  await expect(origin.locator("option")).toHaveCount(total);
  await expect(page.locator(".results")).toHaveCount(0);
});

test("elige solo paraderos y muestra líneas únicamente en los resultados del trayecto", async ({ page }) => {
  await page.goto("/");
  const origin = page.getByLabel("Origen", { exact: true });
  const destination = page.getByLabel("Destino", { exact: true });
  const names = await origin.locator("option").allTextContents();
  expect(names.some((name) => /Batman|Correcaminos|RTU-|→| · parada /.test(name))).toBe(false);
  expect(await page.locator(".map-legend").textContent()).not.toMatch(/Batman|Satélite|Correcaminos/);
  await expect(page.getByRole("heading", { name: "Líneas y rutas para tu trayecto" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Buscar viaje", exact: true })).toBeDisabled();
  await origin.selectOption({ label: "Hospital Regional" });
  await destination.selectOption({ label: "Universidad Andina" });
  await page.getByLabel("Fecha y hora de salida").fill("2026-11-24T08:00");
  const request = page.waitForRequest((request) => request.url().endsWith("/api/planner") && request.method() === "POST");
  await page.getByRole("button", { name: "Buscar viaje", exact: true }).click();
  expect((await request).postDataJSON().groupStops).toBe(true);
  await expect(page.getByRole("heading", { name: "Líneas y rutas para tu trayecto" })).toBeVisible();
  await expect(page.locator(".results .leg").first()).toBeVisible();
  await destination.selectOption({ label: "Plaza San Francisco" });
  await expect(page.locator(".results")).toHaveCount(0);
  await page.screenshot({ path: "test-results/routes/selectores-paraderos.png", fullPage: false });
});

test("avisa antes de bajar, al transbordar y al llegar, con notificaciones opcionales", async ({ page }) => {
  await page.addInitScript(() => {
    const messages: string[] = [];
    Object.defineProperty(window, "__tripNotifications", { value: messages });
    class TestNotification {
      static permission = "granted";
      static async requestPermission() { return "granted"; }
      constructor(title: string) { messages.push(title); }
    }
    Object.defineProperty(window, "Notification", { configurable: true, value: TestNotification });
  });
  const first = network.routes.find((route) => route.name.includes("Batman → Apv Machupicol"))!;
  const second = network.routes.find((route) => route.name.includes("Patrón de San Jerónimo → San Jerónimo"))!;
  const transfer = network.stops.find((stop) => stop.name === "Hospital Regional")!.id;
  const makeLeg = (routeId: string, incoming: boolean) => {
    const ordered = network.routeStops.filter((s) => s.route_id === routeId);
    const index = ordered.findIndex((s) => s.stop_id === transfer);
    const stops = incoming ? ordered.slice(index - 2, index + 1) : ordered.slice(index, index + 3);
    return { routeId, scheduleId: "estimated:test", from: stops[0].stop_id, to: stops.at(-1)!.stop_id, departure: 28800, arrival: 29400, stopIds: stops.map((s) => s.stop_id) };
  };
  const journey: Journey = { legs: [makeLeg(first.id, true), makeLeg(second.id, false)], arrival: 30000, durationSeconds: 1200, transfers: 1, estimated: true };
  journey.legs[0].roadGeometry = { coordinates: [[[-71.98, -13.52], [-71.97, -13.53]]], distanceMeters: 1500, roadNames: [], source: "test", generatedAt: "2026-11-27" };
  await page.route("**/api/planner", (route) => route.fulfill({ json: { journey, journeys: [journey] } }));
  await page.goto(`/?origin=${journey.legs[0].from}&destination=${journey.legs[1].to}`);
  await page.getByRole("button", { name: "Buscar viaje", exact: true }).click();
  const guide = page.getByRole("region", { name: "Acompañamiento de viaje" });
  await guide.getByText("Configurar avisos del viaje", { exact: true }).click();
  const dismissAlert = () => guide.getByRole("button", { name: /^Entendido/ }).click();
  await guide.getByRole("button", { name: "Probar aviso", exact: true }).click();
  await expect(guide.getByRole("alert")).toContainText("Prueba de alerta");
  await expect(guide.getByRole("dialog")).toBeVisible();
  await dismissAlert();
  expect(await page.evaluate(() => (window as unknown as { __tripNotifications: string[] }).__tripNotifications)).toEqual([]);
  await guide.getByRole("button", { name: "Activar notificaciones del navegador" }).click();
  await guide.getByRole("button", { name: "Seguir recorrido manualmente" }).click();
  await guide.getByRole("button", { name: "Ya abordé el vehículo" }).click();
  await expect(guide.getByRole("alert")).toContainText("Prepárate para transbordar");
  await expect(guide.getByRole("alert")).toContainText("Faltan 2 paradas");
  await dismissAlert();
  await guide.getByRole("button", { name: "Confirmar siguiente parada" }).click();
  await expect(guide.getByRole("alert")).toContainText("Falta 1 parada");
  expect(await page.evaluate(() => (window as unknown as { __tripNotifications: string[] }).__tripNotifications)).toEqual(["Prepárate para transbordar", "Prepárate para transbordar"]);
  await dismissAlert();
  await guide.getByRole("button", { name: "Confirmar siguiente parada" }).click();
  await expect(guide.getByRole("alert")).toContainText("Realiza tu transbordo");
  await dismissAlert();
  await guide.getByRole("button", { name: "Ya abordé el vehículo" }).click();
  await expect(guide.getByRole("alert")).toContainText("Prepárate para bajar");
  await dismissAlert();
  await guide.getByLabel("Activar avisos del viaje").uncheck();
  await expect(guide.getByRole("alert")).toHaveCount(0);
  const sent = await page.evaluate(() => (window as unknown as { __tripNotifications: string[] }).__tripNotifications.length);
  await guide.getByRole("button", { name: "Confirmar siguiente parada" }).click();
  await guide.getByRole("button", { name: "Confirmar siguiente parada" }).click();
  expect(await page.evaluate(() => (window as unknown as { __tripNotifications: string[] }).__tripNotifications.length)).toBe(sent);
  await guide.getByRole("button", { name: "Finalizar acompañamiento" }).click();
  await guide.getByLabel("Activar avisos del viaje").check();
  await guide.getByRole("button", { name: "Seguir recorrido manualmente" }).click();
  for (let leg = 0; leg < 2; leg++) {
    await guide.getByRole("button", { name: "Ya abordé el vehículo" }).click();
    await dismissAlert();
    await guide.getByRole("button", { name: "Confirmar siguiente parada" }).click();
    await dismissAlert();
    await guide.getByRole("button", { name: "Confirmar siguiente parada" }).click();
    if (leg === 0) await dismissAlert();
  }
  await expect(guide.getByRole("alert")).toContainText("Llegaste a tu destino");
  await dismissAlert();
  await guide.getByRole("button", { name: "Finalizar acompañamiento" }).click();
  await page.clock.install();
  await page.setViewportSize({ width: 390, height: 844 });
  await guide.getByText("Configurar avisos del viaje", { exact: true }).click();
  await guide.screenshot({ path: test.info().outputPath("tarjeta-viaje-mobile.png") });
  await guide.getByRole("button", { name: "Simular recorrido", exact: true }).click();
  for (let leg = 0; leg < 2; leg++) {
    await guide.getByRole("button", { name: "Ya abordé el vehículo" }).click();
    await expect(guide.getByRole("dialog")).toContainText("Faltan 2 paradas");
    await page.clock.runFor(6000);
    await expect(guide.getByRole("dialog")).toContainText("Faltan 2 paradas");
    if (leg === 0) await page.screenshot({ path: test.info().outputPath("alerta-simulacion-mobile.png") });
    await dismissAlert();
    if (leg === 0) {
      await guide.getByRole("button", { name: "Pausar simulación" }).click();
      await page.clock.runFor(6000);
      await expect(guide.getByRole("dialog")).not.toBeVisible();
      await guide.getByRole("button", { name: "Reanudar simulación" }).click();
    }
    await page.clock.runFor(3100);
    await expect(guide.getByRole("dialog")).toContainText("Falta 1 parada");
    await dismissAlert();
    await page.clock.runFor(3100);
    await expect(guide.getByRole("dialog")).toContainText(leg === 0 ? "Realiza tu transbordo" : "Llegaste a tu destino");
    await dismissAlert();
  }
  await guide.getByRole("button", { name: "Finalizar acompañamiento" }).click();
  await guide.getByRole("button", { name: "Seguir recorrido manualmente" }).click();
  await expect(page.locator(".simulation-vehicle")).toBeVisible();
  await page.clock.runFor(46000);
  await expect(guide.getByRole("dialog")).toContainText("Llegaste a tu destino");
  await expect(guide.getByRole("dialog")).toContainText("Tu viaje ha finalizado");
  await dismissAlert();
  await page.getByRole("button", { name: "Reiniciar recorrido", exact: true }).click();
  await page.clock.runFor(46000);
  await expect(guide.getByRole("dialog")).toContainText("Llegaste a tu destino");
});

test("calcula por API los veinte sentidos sin Supabase", async ({ request }) => {
  test.setTimeout(90000);
  for (const route of network.routes) {
    const stops = network.routeStops.filter((s) => s.route_id === route.id);
    const response = await request.post("/api/planner", { data: { origin: stops[0].stop_id, destination: stops.at(-1)!.stop_id, departure: "2026-11-24T08:00" } });
    expect(response.ok(), route.name).toBe(true);
    const result = await response.json();
    expect(result.journey, route.name).toBeTruthy();
    expect(result.journey.estimated).toBe(true);
    expect(result.timingBasis).toBe("estimated-published-routes");
  }
});

test("navega del recorrido completo a un viaje y consulta paradas", async ({ page }) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/lineas?q=Pegaso");
  await expect(page.getByRole("heading", { name: "Pegaso", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "RTU-05 Pegaso" }).click();
  await expect(page.locator("details")).toHaveCount(2);
  await expect(page.locator("details ol li")).toHaveCount(131);
  await page.getByRole("button", { name: "Guardar favorito", exact: true }).click();
  await page.goto("/favoritos");
  await expect(page.getByRole("region", { name: "Favoritos de este navegador" }).getByRole("link", { name: "Pegaso", exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Quitar favorito", exact: true })).toBeVisible();
  await page.getByRole("region", { name: "Favoritos de este navegador" }).getByRole("link", { name: "Pegaso", exact: true }).click();
  await page.getByRole("link", { name: "Planificar entre cabeceras de este sentido" }).first().click();
  await page.getByLabel("Fecha y hora de salida").fill("2026-11-24T08:00");
  await page.getByRole("button", { name: "Buscar viaje", exact: true }).click();
  await expect(page.getByText("Llegada estimada:", { exact: false })).toBeVisible();
  await page.getByText("Indicaciones paso a paso", { exact: true }).click();
  await expect(page.locator(".results details ol li").first()).toBeVisible();
  await page.screenshot({ path: "test-results/routes/planificador.png", fullPage: false });
  await page.goto("/paradas?q=Aeropuerto");
  await expect(page.getByRole("button", { name: "Aeropuerto", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Aeropuerto", exact: true }).click();
  await expect(page.getByText("Sin coordenadas de embarque verificadas", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Servicio referencial por línea" })).toBeVisible();
  expect(errors).toEqual([]);
});
