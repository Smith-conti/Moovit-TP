import { describe, it, expect } from "vitest";
import {
  nextDepartures,
  stopTimetable,
  nearbyStops,
  relevantAlerts,
  limaDateTime,
  type Arrival,
  type ServiceAlert,
} from "../src/domain/services/transit";
import type { Network } from "../src/domain/entities/network";
const now = new Date("2026-11-20T13:05:00Z");
const n: Network = {
  stops: [
    { id: "a", name: "A", latitude: -13.52, longitude: -71.98 },
    { id: "b", name: "B", latitude: -13.521, longitude: -71.98 },
    { id: "far", name: "Lejos", latitude: -12, longitude: -77 },
  ],
  lines: [{ id: "l", code: "L", name: "Línea", color: "#0f766e" }],
  routes: [{ id: "r", line_id: "l", name: "Ida" }],
  routeStops: [
    { route_id: "r", stop_id: "a", sequence: 0, elapsed_seconds: 0 },
    { route_id: "r", stop_id: "b", sequence: 1, elapsed_seconds: 600 },
  ],
  schedules: [
    { id: "s", route_id: "r", departure_time: "08:00:00" },
    { id: "s2", route_id: "r", departure_time: "08:30:00" },
  ],
};
const arrival: Arrival = {
  id: "obs",
  route_id: "r",
  stop_id: "b",
  observed_at: "2026-11-20T13:04:00Z",
  expected_at: "2026-11-20T13:12:00Z",
  valid_until: "2026-11-20T13:20:00Z",
  source: "Proveedor de prueba",
  is_demo: false,
};
describe("horarios, cercanía y vigencia", () => {
  it("calcula el horario de cada parada con su tiempo acumulado", () =>
    expect(stopTimetable(n, "b").map((s) => s.time)).toEqual([
      8 * 3600 + 600,
      8 * 3600 + 2400,
    ]));
  it("convierte consultas a la zona horaria de Lima", () =>
    expect(limaDateTime(now)).toBe("2026-11-20T08:05"));
  it("usa horarios programados cuando no hay fuente en tiempo real", () =>
    expect(nextDepartures(n, "b", [], now)[0]).toMatchObject({
      kind: "scheduled",
      time: 29400,
      dayOffset: 0,
    }));
  it("muestra observaciones vigentes con fuente y evita duplicar la llegada programada cercana", () => {
    const rows = nextDepartures(n, "b", [arrival], now);
    expect(rows[0]).toMatchObject({
      kind: "realtime",
      source: arrival.source,
      time: 29520,
    });
    expect(
      rows.some(
        (s) => s.kind === "scheduled" && s.dayOffset === 0 && s.time === 29400,
      ),
    ).toBe(false);
  });
  it("nunca etiqueta observaciones simuladas como tiempo real", () =>
    expect(
      nextDepartures(n, "b", [{ ...arrival, is_demo: true }], now)[0].kind,
    ).toBe("simulated"));
  it("interpreta vigencia como frescura de la predicción y no como límite de hora de llegada", () =>
    expect(
      nextDepartures(
        n,
        "b",
        [{ ...arrival, valid_until: "2026-11-20T13:06:00Z" }],
        now,
      )[0].kind,
    ).toBe("realtime"));
  it("descarta observaciones vencidas, futuras o sin fuente y recupera el horario programado", () => {
    for (const bad of [
      { ...arrival, valid_until: "2026-11-20T13:04:59Z" },
      { ...arrival, observed_at: "2026-11-20T13:06:00Z" },
      { ...arrival, source: "" },
      { ...arrival, expected_at: "bad-date" },
    ])
      expect(nextDepartures(n, "b", [bad], now)[0].kind).toBe("scheduled");
  });
  it("identifica como mañana las próximas salidas después del cierre de servicio", () =>
    expect(
      nextDepartures(n, "b", [], new Date("2026-11-21T04:00:00Z"))[0],
    ).toMatchObject({ dayOffset: 1, time: 29400 }));
  it("ordena puntos cercanos y excluye los que quedan fuera del radio", () => {
    const near = nearbyStops(n.stops, n.stops[0], 200);
    expect(near.map((s) => s.id)).toEqual(["a", "b"]);
    expect(near[1].distance).toBeGreaterThan(100);
  });
  it("filtra alertas por favoritos y vigencia, incluyendo avisos generales", () => {
    const base: ServiceAlert = {
      id: "1",
      title: "Aviso",
      description: "Cambio",
      line_id: "l",
      stop_id: null,
      starts_at: "2026-11-20T00:00:00Z",
      ends_at: "2026-11-21T00:00:00Z",
      is_demo: true,
    };
    const alerts = [
      base,
      { ...base, id: "2", line_id: "other" },
      { ...base, id: "3", line_id: null },
      { ...base, id: "4", ends_at: "2026-11-20T12:00:00Z" },
    ];
    expect(relevantAlerts(alerts, ["l"], [], now).map((a) => a.id)).toEqual([
      "1",
      "3",
    ]);
  });
});
