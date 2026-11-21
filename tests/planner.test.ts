import { describe, it, expect } from "vitest";
import { plan, planAlternatives } from "../src/domain/routing/planner";
import type { Network } from "../src/domain/entities/network";
const n: Network = {
  stops: ["a", "b", "c", "d"].map((id) => ({
    id,
    name: id,
    latitude: 0,
    longitude: 0,
  })),
  lines: [],
  routes: [
    { id: "r1", line_id: "l1", name: "1" },
    { id: "r2", line_id: "l2", name: "2" },
  ],
  routeStops: [
    { route_id: "r1", stop_id: "a", sequence: 0, elapsed_seconds: 0 },
    { route_id: "r1", stop_id: "b", sequence: 1, elapsed_seconds: 600 },
    { route_id: "r2", stop_id: "b", sequence: 0, elapsed_seconds: 0 },
    { route_id: "r2", stop_id: "c", sequence: 1, elapsed_seconds: 600 },
  ],
  schedules: [
    { id: "s1", route_id: "r1", departure_time: "08:00:00" },
    { id: "s2", route_id: "r2", departure_time: "08:12:00" },
    { id: "s3", route_id: "r2", departure_time: "08:20:00" },
  ],
};
describe("planificación con horarios", () => {
  it("devuelve alternativas estructuralmente distintas ordenadas por llegada", () => {
    const extra = {
      ...n,
      routes: [...n.routes, { id: "direct", line_id: "l3", name: "Directo" }],
      routeStops: [
        ...n.routeStops,
        { route_id: "direct", stop_id: "a", sequence: 0, elapsed_seconds: 0 },
        {
          route_id: "direct",
          stop_id: "c",
          sequence: 1,
          elapsed_seconds: 2400,
        },
      ],
      schedules: [
        ...n.schedules,
        { id: "sd", route_id: "direct", departure_time: "08:00:00" },
      ],
    };
    const alternatives = planAlternatives(extra, "a", "c", 28800);
    expect(alternatives).toHaveLength(2);
    expect(alternatives.map((j) => j.transfers)).toEqual([1, 0]);
    expect(
      new Set(alternatives.map((j) => j.legs.map((l) => l.routeId).join("|")))
        .size,
    ).toBe(2);
  });
  it("no presenta como alternativa dividir un mismo vehículo en varios tramos", () => {
    const extended = {
      ...n,
      routeStops: [
        ...n.routeStops,
        { route_id: "r1", stop_id: "d", sequence: 2, elapsed_seconds: 1200 },
      ],
    };
    const results = planAlternatives(extended, "a", "d", 28800);
    expect(results).toHaveLength(1);
    expect(results[0].transfers).toBe(0);
  });
  it("incluye espera inicial en un viaje directo", () => {
    expect(plan(n, "a", "b", 7 * 3600 + 55 * 60)).toMatchObject({
      arrival: 8 * 3600 + 600,
      durationSeconds: 900,
      transfers: 0,
    });
  });
  it("descarta un transbordo sin los cinco minutos mínimos", () => {
    const result = plan(n, "a", "c", 8 * 3600);
    expect(result?.legs[1].scheduleId).toBe("s3");
    expect(result?.transfers).toBe(1);
    expect(result?.arrival).toBe(8 * 3600 + 30 * 60);
  });
  it("respeta el sentido", () =>
    expect(plan(n, "b", "a", 7 * 3600)).toBeNull());
  it("informa conexiones inexistentes", () =>
    expect(plan(n, "a", "d", 7 * 3600)).toBeNull());
  it("no aborda servicios que ya salieron", () =>
    expect(plan(n, "a", "b", 9 * 3600)).toBeNull());
  it("rechaza entradas inválidas", () => {
    expect(() => plan(n, "x", "b", 0)).toThrow();
    expect(() => plan(n, "a", "a", 0)).toThrow();
    expect(() => plan(n, "a", "b", NaN)).toThrow();
  });
  it("no permite llegadas fuera de la fecha consultada", () => {
    const late = {
      ...n,
      schedules: [{ id: "late", route_id: "r1", departure_time: "23:55:00" }],
    };
    expect(plan(late, "a", "b", 23 * 3600)).toBeNull();
  });
});
