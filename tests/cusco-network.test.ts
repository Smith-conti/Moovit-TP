import { describe, expect, it } from "vitest";
import { buildCuscoNetwork } from "../src/features/network/cusco-network";
import { planAlternatives } from "../src/domain/routing/planner";
import { distanceMeters, nearbyStops } from "../src/domain/services/transit";
import sequences from "../src/data/cusco-route-sequences.json";

const network = buildCuscoNetwork();
describe("red funcional de colectivos de Cusco", () => {
  it("conserva las veinte secuencias completas, duración y referencias", () => {
    expect(network.lines).toHaveLength(10);
    expect(network.routes).toHaveLength(20);
    expect(new Set(network.stops.map((stop) => stop.id)).size).toBe(network.stops.length);
    for (const route of network.routes) {
      const source = sequences.routes.flatMap((line) => line.directions).find((d) => d.sourceUrl === route.sourceUrl)!;
      const stops = network.routeStops.filter((s) => s.route_id === route.id);
      expect(stops).toHaveLength(source.count);
      expect(new Set(stops.map((s) => s.stop_id)).size).toBe(stops.length);
      expect(stops.at(-1)!.elapsed_seconds).toBe(source.durationMinutes * 60);
    }
  });
  it("calcula los veinte recorridos de cabecera a cabecera respetando el sentido", () => {
    for (const route of network.routes) {
      const stops = network.routeStops.filter((s) => s.route_id === route.id);
      const isolated = { ...network, routes: [route], routeStops: stops };
      const result = planAlternatives(isolated, stops[0].stop_id, stops.at(-1)!.stop_id, 8 * 3600, 1);
      expect(result).toHaveLength(1);
      expect(result[0].legs[0].stopIds).toHaveLength(stops.length);
      expect(result[0].estimated).toBe(true);
      expect(planAlternatives(isolated, stops.at(-1)!.stop_id, stops[0].stop_id, 8 * 3600, 1)).toEqual([]);
      expect(planAlternatives(isolated, stops[0].stop_id, stops.at(-1)!.stop_id, 23 * 3600, 1)).toEqual([]);
    }
  });
  it("encuentra alternativas y transbordos sin unir paradas ambiguas", () => {
    const route = network.routes.find((r) => r.name.includes("Pegaso → Capilla-"))!;
    const target = network.routes.find((r) => r.name.includes("Batman → Apv Machupicol"))!;
    const origin = network.routeStops.find((s) => s.route_id === route.id)!.stop_id;
    const destination = network.routeStops.filter((s) => s.route_id === target.id).at(-1)!.stop_id;
    const result = planAlternatives(network, origin, destination, 8 * 3600);
    expect(result.length).toBeGreaterThan(0);
    expect(result[0].transfers).toBeGreaterThan(0);
    expect(result.every((journey) => journey.transfers <= 2)).toBe(true);
    const unnamed = network.stops.filter((s) => s.name.startsWith("No Name ·"));
    expect(unnamed.length).toBeGreaterThan(10);
    for (const stop of unnamed) expect(network.routeStops.filter((s) => s.stop_id === stop.id)).toHaveLength(1);
  });
  it("no inventa coordenadas ni incluye puntos desconocidos en proximidad", () => {
    const unknown = network.stops.find((s) => s.latitude === null)!;
    expect(distanceMeters(unknown, unknown)).toBe(Infinity);
    expect(nearbyStops([unknown], { latitude: -13.52, longitude: -71.98 })).toEqual([]);
    expect(network.schedules).toEqual([]);
  });
});
