import { describe, it, expect } from "vitest";
import places from "../src/data/cusco-places.json";
import roads from "../src/data/cusco-roads.json";
import { attachRoadGeometry } from "../src/features/planner/road-geometry";
import { plan, type Journey } from "../src/domain/routing/planner";
import type { Network } from "../src/domain/entities/network";
const network: Network = {
  stops: places.stops,
  lines: places.lines,
  routes: places.routes,
  routeStops: places.routes.flatMap((r) =>
    r.stopIds.map((id, i) => ({
      route_id: r.id,
      stop_id: id,
      sequence: i,
      elapsed_seconds: i * 360,
    })),
  ),
  schedules: places.routes.flatMap((r) =>
    ["08:00:00", "08:30:00", "09:00:00"].map((time) => ({
      id: `${r.id}-${time}`,
      route_id: r.id,
      departure_time: time,
    })),
  ),
};
function ride(route = places.routes[0]): Journey {
  return {
    arrival: 30240,
    durationSeconds: 1440,
    transfers: 0,
    legs: [
      {
        routeId: route.id,
        scheduleId: "scheduled",
        from: route.stopIds[0],
        to: route.stopIds.at(-1)!,
        departure: 28800,
        arrival: 30240,
        stopIds: route.stopIds,
      },
    ],
  };
}
describe("geometrías viales de Cusco", () => {
  it("contiene 12 lugares con nombres, coordenadas y referencias cartográficas", () => {
    expect(places.stops).toHaveLength(12);
    for (const stop of places.stops) {
      expect(stop.name).not.toMatch(/demo/i);
      expect(stop.osmUrl).toMatch(
        /^https:\/\/www.openstreetmap.org\/(node|way)\/\d+$/,
      );
      expect(stop.latitude).toBeGreaterThan(-13.56);
      expect(stop.latitude).toBeLessThan(-13.5);
      expect(stop.longitude).toBeGreaterThan(-72);
      expect(stop.longitude).toBeLessThan(-71.93);
    }
  });
  it("dibuja calles detalladas para los seis recorridos, sin usar solo los vértices de paradas", () => {
    for (const route of places.routes) {
      const result = attachRoadGeometry(network, ride(route))!;
      expect(result.legs[0].roadGeometry?.coordinates).toHaveLength(4);
      expect(
        result.legs[0].roadGeometry!.coordinates.flat().length,
      ).toBeGreaterThan(10);
      expect(result.legs[0].roadGeometry!.distanceMeters).toBeGreaterThan(1000);
    }
  });
  it("mantiene los trazados distintos de ida y regreso", () => {
    expect(roads.routes[0].segments.flatMap((s) => s.coordinates)).not.toEqual(
      roads.routes[1].segments.flatMap((s) => s.coordinates).reverse(),
    );
  });
  it("selecciona solo los tramos incluidos en el viaje", () => {
    const journey = ride();
    journey.legs[0].stopIds = places.routes[0].stopIds.slice(1, 4);
    journey.legs[0].from = journey.legs[0].stopIds[0];
    journey.legs[0].to = journey.legs[0].stopIds.at(-1)!;
    const geometry = attachRoadGeometry(network, journey)!.legs[0]
      .roadGeometry!;
    expect(geometry.coordinates).toHaveLength(2);
    expect(geometry.distanceMeters).toBeCloseTo(
      roads.routes[0].segments[1].distanceMeters +
        roads.routes[0].segments[2].distanceMeters,
    );
  });
  it("incluye dos geometrías de calles para un viaje con transbordo", () => {
    const journey = attachRoadGeometry(
      network,
      plan(network, places.stops[0].id, places.stops[8].id, 28800),
    )!;
    expect(journey.transfers).toBe(1);
    expect(journey.arrival).toBe(32040);
    expect(journey.legs.every((l) => l.roadGeometry)).toBe(true);
  });
  it("no reutiliza trazados si las coordenadas cambian", () => {
    const changed = {
      ...network,
      stops: network.stops.map((s, i) =>
        i === 0 ? { ...s, latitude: s.latitude! + 0.001 } : s,
      ),
    };
    expect(
      attachRoadGeometry(changed, ride())!.legs[0].roadGeometry,
    ).toBeUndefined();
  });
  it("no reutiliza trazados si cambia el orden del recorrido", () => {
    const changed = {
      ...network,
      routeStops: network.routeStops.map((s) =>
        s.route_id === places.routes[0].id
          ? { ...s, sequence: 4 - s.sequence }
          : s,
      ),
    };
    expect(
      attachRoadGeometry(changed, ride())!.legs[0].roadGeometry,
    ).toBeUndefined();
  });
  it("omite el trazo cuando no existe geometría, sin inventar una recta", () => {
    const journey = ride();
    journey.legs[0].routeId = "unknown";
    expect(
      attachRoadGeometry(network, journey)!.legs[0].roadGeometry,
    ).toBeUndefined();
    expect(attachRoadGeometry(network, null)).toBeNull();
  });
});
