import { describe, expect, it } from "vitest";
import { connectedStopOptions, connectionIndex } from "../src/domain/services/stop-connections";
import { stopOptions } from "../src/domain/services/stop-options";
import { planAlternatives } from "../src/domain/routing/planner";
import type { Network } from "../src/domain/entities/network";

const network: Network = {
  stops: ["a", "b", "c", "d", "e", "z"].map((id) => ({ id, name: id, latitude: null, longitude: null })),
  lines: [], schedules: [],
  routes: ["r1", "r2", "r3", "r4"].map((id) => ({ id, line_id: id, name: id, service: { start: 18000, end: 79200, headwaySeconds: 600, hoursConfirmed: true } })),
  routeStops: [["a", "b"], ["b", "c"], ["c", "d"], ["d", "e"]].flatMap((stops, index) => stops.map((id, sequence) => ({ route_id: `r${index + 1}`, stop_id: id, sequence, elapsed_seconds: sequence * 600 }))),
};
const options = stopOptions(network);
const index = connectionIndex(network);
describe("conexión de paraderos en ambos sentidos", () => {
  it("distingue viajes directos, uno y dos transbordos, y excluye más de dos", () => {
    expect([...connectedStopOptions(index, options, "a")]).toEqual([["b", 1], ["c", 2], ["d", 3]]);
  });
  it("filtra orígenes hacia el destino respetando la dirección", () => {
    expect([...connectedStopOptions(index, options, "d", true)]).toEqual([["a", 3], ["b", 2], ["c", 1]]);
    expect(connectedStopOptions(index, options, "a", true).size).toBe(0);
    expect(connectedStopOptions(index, options, "z").size).toBe(0);
    expect(connectedStopOptions(index, options, "inexistente").size).toBe(0);
  });
  it("coincide con el planificador sin depender del horario de la búsqueda", () => {
    for (const origin of options) for (const destination of options.filter((option) => option.id !== origin.id)) {
      const connected = connectedStopOptions(index, options, origin.id).has(destination.id);
      expect(connected).toBe(planAlternatives(network, origin.id, destination.id, 28800, 1).length > 0);
    }
    expect(connectedStopOptions(index, options, "a").has("d")).toBe(true);
    expect(planAlternatives(network, "a", "d", 23 * 3600)).toEqual([]);
  });
  it("no convierte nombres repetidos en puntos de transbordo", () => {
    const repeated: Network = {
      ...network,
      stops: [...network.stops, { id: "b2", name: "b", latitude: null, longitude: null }],
      routeStops: network.routeStops.map((stop) => stop.route_id === "r2" && stop.stop_id === "b" ? { ...stop, stop_id: "b2" } : stop),
    };
    const groups = stopOptions(repeated);
    const routes = connectionIndex(repeated);
    expect(connectedStopOptions(routes, groups, "a").has("c")).toBe(false);
    expect(connectedStopOptions(routes, groups, "b").has("c")).toBe(true);
    expect(connectedStopOptions(routes, groups, "b").has("b")).toBe(false);
  });
});
