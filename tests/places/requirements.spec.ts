import { test, expect } from "@playwright/test";
import places from "../../src/data/cusco-places.json";
import type { Journey } from "../../src/domain/routing/planner";

test("RF-02: sigue cambios de GPS y libera la ubicación al terminar", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ ...places.stops[0], accuracy: 10 });
  await page.addInitScript(() => {
    const original = navigator.geolocation.clearWatch.bind(
      navigator.geolocation,
    );
    (window as unknown as { __cleared: number }).__cleared = 0;
    Object.defineProperty(navigator.geolocation, "clearWatch", {
      value: (id: number) => {
        (window as unknown as { __cleared: number }).__cleared++;
        original(id);
      },
    });
  });
  await page.goto("/direcciones");
  await page
    .getByLabel("Origen", { exact: true })
    .selectOption({ label: "Mercado de San Pedro" });
  await page
    .getByLabel("Destino", { exact: true })
    .selectOption({ label: "Terminal Terrestre de Cusco" });
  await page.getByLabel("Fecha y hora de salida").fill("2026-11-20T08:00");
  const response = page.waitForResponse(
    (r) => r.url().endsWith("/api/planner") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Buscar viaje", exact: true }).click();
  const { journey }: { journey: Journey } = await (await response).json();
  const guide = page.getByRole("region", { name: "Acompañamiento de viaje" });
  await guide
    .getByRole("button", { name: "Comenzar con mi ubicación" })
    .click();
  for (const [legIndex, leg] of journey.legs.entries()) {
    await guide.getByRole("button", { name: "Ya abordé el vehículo" }).click();
    for (const [index, id] of leg.stopIds.slice(1).entries()) {
      const stop = places.stops.find((s) => s.id === id)!;
      await context.setGeolocation({
        latitude: stop.latitude,
        longitude: stop.longitude,
        accuracy: 10,
      });
      if (index === leg.stopIds.length - 2) {
        if (legIndex === journey.legs.length - 1)
          await expect(
            guide.getByText(/Has llegado a Terminal Terrestre/),
          ).toBeVisible();
        else
          await expect(
            guide.getByRole("button", { name: "Ya abordé el vehículo" }),
          ).toBeVisible();
      } else {
        const next = places.stops.find((s) => s.id === leg.stopIds[index + 2])!;
        await expect(guide.locator(".notice")).toContainText(next.name);
      }
    }
  }
  await guide.getByRole("button", { name: "Finalizar acompañamiento" }).click();
  expect(
    await page.evaluate(
      () => (window as unknown as { __cleared: number }).__cleared,
    ),
  ).toBeGreaterThan(0);
});

test("RF-03: ante fallo del proveedor descarta llegadas dinámicas y conserva horarios", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/paradas?q=Mercado%20de%20San%20Pedro");
  await page.getByLabel("Buscar parada").fill("Qorikancha");
  await expect(
    page
      .getByRole("list", { name: "Resultados de paradas" })
      .getByRole("button", { name: "Qorikancha", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Buscar parada").fill("Mercado de San Pedro");
  const detail = page.getByRole("region", { name: "Detalle de parada" });
  await expect(detail.locator(".departure-time.simulated")).toHaveCount(1);
  await page.route("**/api/service", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: "Sin proveedor" }),
    }),
  );
  await page.clock.fastForward(31000);
  await expect(
    detail.getByText(/No se pudo actualizar el servicio/),
  ).toBeVisible();
  await expect(detail.locator(".departure-time.simulated")).toHaveCount(0);
  await expect(
    detail.locator(".departure-time.scheduled").first(),
  ).toBeVisible();
});
test("RF-01 y RF-02: compara alternativas y acompaña abordajes, transbordos y descenso", async ({
  page,
}) => {
  await page.goto("/direcciones");
  await page
    .getByLabel("Origen", { exact: true })
    .selectOption({ label: "Mercado de San Pedro" });
  await page
    .getByLabel("Destino", { exact: true })
    .selectOption({ label: "Terminal Terrestre de Cusco" });
  await page.getByLabel("Fecha y hora de salida").fill("2026-11-20T08:00");
  const responsePromise = page.waitForResponse(
    (r) => r.url().endsWith("/api/planner") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Buscar viaje", exact: true }).click();
  const { journeys } = await (await responsePromise).json();
  expect(journeys.length).toBeGreaterThanOrEqual(2);
  await page.getByRole("button", { name: /Opción 2/ }).click();
  await expect(page.getByRole("button", { name: /Opción 2/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: /Opción 1/ }).click();
  await expect(
    page.getByText("Indicaciones paso a paso", { exact: true }),
  ).toBeVisible();
  const guide = page.getByRole("region", { name: "Acompañamiento de viaje" });
  await guide.getByRole("button", { name: "Simular recorrido" }).click();
  await expect(guide.getByText("SIMULACIÓN EN MAPA · NO USA GPS")).toBeVisible();
  await guide.getByRole("button", { name: "Abordar en simulación" }).click();
  for (let i = 0; i < 12; i++) {
    if (await guide.getByText(/Has llegado a .*Baja del vehículo/).count())
      break;
    const board = guide.getByRole("button", { name: "Abordar en simulación" });
    if (await board.count()) await board.click();
    else
      await guide
        .getByRole("button", { name: "Avanzar al siguiente punto" })
        .click();
  }
  await expect(
    guide.getByText(/Has llegado a Terminal Terrestre de Cusco/),
  ).toBeVisible();
  await guide.getByRole("button", { name: "Finalizar acompañamiento" }).click();
  await expect(
    guide.getByRole("button", { name: "Comenzar con mi ubicación" }),
  ).toBeVisible();
});
test("RF-03: ubicación con consentimiento, puntos cercanos y horario de cada parada", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({
    latitude: places.stops[0].latitude,
    longitude: places.stops[0].longitude,
    accuracy: 10,
  });
  await page.goto("/paradas");
  await expect(page.getByLabel("Radio de búsqueda")).toHaveCount(0);
  await page.getByRole("button", { name: "Usar mi ubicación" }).click();
  await expect(page.getByLabel("Radio de búsqueda")).toBeVisible();
  await page
    .getByRole("list", { name: "Resultados de paradas" })
    .getByRole("button", { name: /Mercado de San Pedro/ })
    .click();
  const detail = page.getByRole("region", { name: "Detalle de parada" });
  await expect(
    detail.getByRole("heading", { name: "Mercado de San Pedro" }),
  ).toBeVisible();
  await expect(
    detail.getByText("Próximas llegadas", { exact: true }),
  ).toBeVisible();
  await expect(
    detail.getByText("Simulador de pruebas", { exact: true }),
  ).toBeVisible();
  await detail
    .getByText("Horario completo de esta parada", { exact: true })
    .click();
  await expect(
    detail.getByRole("cell", { name: "08:00 · simulado", exact: true }).first(),
  ).toBeVisible();
  await expect(detail.locator(".departure-time.realtime")).toHaveCount(0);
  await detail
    .getByText("Horario completo de esta parada", { exact: true })
    .click();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/rf03-stops-mobile.png",
    fullPage: true,
  });
});
test("RF-03: denegar ubicación conserva la búsqueda por nombre", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition(
          _success: unknown,
          onError: (error: { code: number }) => void,
        ) {
          onError({ code: 1 });
        },
      },
    }),
  );
  await page.goto("/paradas");
  await page.getByRole("button", { name: "Usar mi ubicación" }).click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "No se pudo obtener tu ubicación" }),
  ).toBeVisible();
  await page.getByLabel("Buscar parada").fill("Qorikancha");
  await expect(
    page
      .getByRole("list", { name: "Resultados de paradas" })
      .getByRole("button"),
  ).toHaveCount(1);
});
test("RF-04: busca líneas y consulta mapa, sentido y horarios por parada", async ({
  page,
}) => {
  await page.goto("/lineas");
  await page.getByLabel("Buscar línea por nombre o código").fill("D2");
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Cultura y Wanchaq" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Centro histórico", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: /D2 Cultura y Wanchaq/ }).click();
  await expect(page.getByLabel("Sentido del recorrido")).toBeVisible();
  await page
    .getByLabel("Sentido del recorrido")
    .selectOption({ label: "D2 · Regreso" });
  await expect(
    page.getByRole("heading", {
      name: "Horarios en Terminal Terrestre de Cusco",
    }),
  ).toBeVisible();
  await expect(
    page.locator('.leaflet-overlay-pane path[stroke-width="5"]'),
  ).toHaveCount(1);
  await page
    .getByRole("button", { name: /2\. Hospital Regional del Cusco/ })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Horarios en Hospital Regional del Cusco",
    }),
  ).toBeVisible();
  await page
    .getByText("Horario completo de esta parada", { exact: true })
    .click();
  await expect(
    page.getByRole("cell", { name: "08:06 · simulado", exact: true }),
  ).toBeVisible();
});
test("RF-05: favoritos sin duplicados, aislamiento de usuarios y avisos de cambios", async ({
  page,
  request,
}) => {
  test.setTimeout(60000);
  await page.addInitScript(() => {
    class MockNotification {
      static permission = "default";
      static async requestPermission() {
        this.permission = "granted";
        return "granted";
      }
      constructor(title: string, options: { body: string }) {
        const w = window as unknown as {
          __notices: { title: string; body: string }[];
        };
        w.__notices.push({ title, body: options.body });
      }
    }
    Object.defineProperty(window, "Notification", { value: MockNotification });
    (window as unknown as { __notices: unknown[] }).__notices = [];
  });
  await page.clock.install();
  await page.goto("/login");
  await page.getByLabel("Correo electrónico").fill("ana@example.test");
  await page.getByLabel("Contraseña").fill("test-password-123");
  await page
    .getByRole("button", { name: "Iniciar sesión", exact: true })
    .click();
  await expect(page).toHaveURL(/\/favoritos$/);
  await page.goto("/lineas");
  const card = page.locator("article").filter({
    has: page.getByRole("heading", { name: "Centro histórico", exact: true }),
  });
  await card
    .getByRole("button", { name: "Guardar favorito", exact: true })
    .click();
  await expect(
    card.getByRole("button", { name: "Quitar favorito", exact: true }),
  ).toBeVisible();
  const duplicate = await page.request.post("/api/favorites", {
    data: { kind: "line", targetId: places.lines[0].id },
    headers: { Origin: "http://localhost:3100" },
  });
  expect(duplicate.ok()).toBe(true);
  await page.goto("/favoritos");
  await expect(
    page.getByRole("heading", { name: "Centro histórico", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Cambio de prueba en Centro histórico", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Activar avisos de mis líneas" })
    .click();
  await expect(
    page.getByRole("button", { name: "Desactivar avisos" }),
  ).toBeVisible();
  expect(
    (
      await request.post("http://127.0.0.1:54329/__test/alerts", {
        headers: { "x-fixture-control": "test-only" },
        data: { title: "Interrupción de prueba recibida" },
      })
    ).ok(),
  ).toBe(true);
  await page.clock.fastForward(31000);
  await expect(
    page.getByText("Interrupción de prueba recibida", { exact: true }),
  ).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as unknown as { __notices: unknown[] }).__notices.length,
      ),
    )
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel("Correo electrónico").fill("bruno@example.test");
  await page.getByLabel("Contraseña").fill("test-password-123");
  await page
    .getByRole("button", { name: "Iniciar sesión", exact: true })
    .click();
  await expect(page.getByText(/Aún no tienes favoritos/)).toBeVisible();
});
