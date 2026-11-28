import { describe, expect, it } from "vitest";
import { buildCuscoNetwork } from "../src/features/network/cusco-network";
import { publishedGeometry, getStopMapPositions } from "../src/features/planner/published-geometry";
import type { Leg } from "../src/domain/routing/planner";
const network = buildCuscoNetwork();
function leg(routeId: string): Leg {
  const stops = network.routeStops.filter((stop) => stop.route_id === routeId);
  return { routeId, scheduleId: "test", from: stops[0].stop_id, to: stops.at(-1)!.stop_id, stopIds: stops.map((stop) => stop.stop_id), departure: 0, arrival: 3600 };
}
describe("trazados publicados", () => {
  it("ubica las ocurrencias por sentido sin convertirlas en coordenadas verificadas", () => {
    const positions = getStopMapPositions(network);
    expect(positions).toHaveLength(network.routeStops.length);
    expect(new Set(positions.map((point) => point.id)).size).toBe(positions.length);
    for (const point of positions) {
      expect(network.stops.some((stop) => stop.id === point.stopId)).toBe(true);
      expect(point.latitude).toBeGreaterThan(-13.7); expect(point.latitude).toBeLessThan(-13.3);
      expect(point.longitude).toBeGreaterThan(-72.2); expect(point.longitude).toBeLessThan(-71.6);
      expect(point.approximate).toBe(true);
    }
    expect(network.stops.some((stop) => stop.latitude === null)).toBe(true);
  });
  it("adjunta geometría a los veinte sentidos y mantiene sus puntos dentro de Cusco", () => {
    for (const route of network.routes) {
      const geometry = publishedGeometry(network, leg(route.id));
      expect(geometry, route.name).toBeDefined();
      expect(geometry!.approximate).toBe(true);
      expect(geometry!.coordinates.flat().length).toBeGreaterThan(10);
      for (const [lon, lat] of geometry!.coordinates.flat()) {
        expect(lon).toBeGreaterThan(-72.2); expect(lon).toBeLessThan(-71.6);
        expect(lat).toBeGreaterThan(-13.7); expect(lat).toBeLessThan(-13.3);
      }
    }
  });
  it("recorta el tramo seleccionado y rechaza secuencias que cambiaron", () => {
    const full = leg(network.routes[0].id);
    const partial = { ...full, from: full.stopIds[10], to: full.stopIds[20], stopIds: full.stopIds.slice(10, 21) };
    expect(publishedGeometry(network, partial)!.distanceMeters).toBeLessThan(publishedGeometry(network, full)!.distanceMeters);
    expect(publishedGeometry(network, { ...partial, stopIds: [...partial.stopIds].reverse() })).toBeUndefined();
  });
});
