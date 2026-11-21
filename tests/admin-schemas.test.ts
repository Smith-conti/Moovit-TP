import { describe, it, expect } from "vitest";
import { adminSchemas, sequenceSchema } from "../src/features/admin/schemas";
const routeId = "30000000-0000-4000-8000-000000000001",
  a = "10000000-0000-4000-8000-000000000001",
  b = "10000000-0000-4000-8000-000000000002";
describe("validación administrativa", () => {
  it("rechaza coordenadas fuera de rango", () =>
    expect(
      adminSchemas.stops.safeParse({
        name: "Parada",
        latitude: 91,
        longitude: -71,
      }).success,
    ).toBe(false));
  it("impide campos adicionales y permisos en formularios", () =>
    expect(
      adminSchemas.lines.safeParse({
        name: "Línea",
        code: "D1",
        color: "#0f766e",
        role: "admin",
      }).success,
    ).toBe(false));
  it("rechaza horarios imposibles", () =>
    expect(
      adminSchemas.schedules.safeParse({
        route_id: routeId,
        departure_time: "24:00",
      }).success,
    ).toBe(false));
  it("rechaza alertas con vigencia invertida", () =>
    expect(
      adminSchemas.service_alerts.safeParse({
        title: "Aviso",
        description: "Demo",
        line_id: null,
        stop_id: null,
        starts_at: "2026-11-20T09:00:00-05:00",
        ends_at: "2026-11-20T08:00:00-05:00",
      }).success,
    ).toBe(false));
  it("acepta secuencias continuas con tiempos crecientes", () =>
    expect(
      sequenceSchema.safeParse({
        routeId,
        stops: [
          { stop_id: a, elapsed_seconds: 0 },
          { stop_id: b, elapsed_seconds: 360 },
        ],
      }).success,
    ).toBe(true));
  it("rechaza paradas duplicadas", () =>
    expect(
      sequenceSchema.safeParse({
        routeId,
        stops: [
          { stop_id: a, elapsed_seconds: 0 },
          { stop_id: a, elapsed_seconds: 360 },
        ],
      }).success,
    ).toBe(false));
  it("rechaza tiempos no crecientes o un inicio distinto de cero", () => {
    expect(
      sequenceSchema.safeParse({
        routeId,
        stops: [
          { stop_id: a, elapsed_seconds: 0 },
          { stop_id: b, elapsed_seconds: 0 },
        ],
      }).success,
    ).toBe(false);
    expect(
      sequenceSchema.safeParse({
        routeId,
        stops: [
          { stop_id: a, elapsed_seconds: 10 },
          { stop_id: b, elapsed_seconds: 360 },
        ],
      }).success,
    ).toBe(false);
  });
});
