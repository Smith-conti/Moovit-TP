import roads from "@/data/cusco-roads.json";
import type { Network } from "@/domain/entities/network";
import type { Journey, Leg } from "@/domain/routing/planner";
import { publishedGeometry } from "./published-geometry";
export function attachRoadGeometry(
  network: Network,
  journey: Journey | null,
): Journey | null {
  if (!journey) return null;
  return {
    ...journey,
    legs: journey.legs.map((leg) => {
      // Never reuse stale road shapes after an administrator edits coordinates/order.
      const { roadGeometry: oldGeometry, ...cleanLeg } = leg;
      void oldGeometry;
      const cached = roads.routes.find((r) => r.routeId === leg.routeId);
      if (!cached) {
        const geometry = publishedGeometry(network, cleanLeg);
        return geometry ? { ...cleanLeg, roadGeometry: geometry } : cleanLeg;
      }
      const current = network.routeStops
        .filter((s) => s.route_id === leg.routeId)
        .sort((a, b) => a.sequence - b.sequence);
      if (
        current.length !== cached.stops.length ||
        cached.stops.some((s, i) => {
          const point = network.stops.find((p) => p.id === s.id);
          return (
            current[i]?.stop_id !== s.id ||
            !point ||
            point.latitude === null || point.longitude === null ||
            Math.abs(point.latitude - s.latitude) > 0.0000001 ||
            Math.abs(point.longitude - s.longitude) > 0.0000001
          );
        })
      )
        return cleanLeg;
      const segments = leg.stopIds
        .slice(0, -1)
        .map((id, i) =>
          cached.segments.find(
            (s) => s.from === id && s.to === leg.stopIds[i + 1],
          ),
        );
      if (!segments.length || segments.some((s) => !s)) return cleanLeg;
      const valid = segments.filter((s) => s !== undefined);
      const roadGeometry: NonNullable<Leg["roadGeometry"]> = {
        coordinates: valid.map((s) => s.coordinates.map((p) => [p[0], p[1]])),
        distanceMeters: valid.reduce((total, s) => total + s.distanceMeters, 0),
        roadNames: [...new Set(valid.flatMap((s) => s.roadNames))],
        source: roads.source,
        generatedAt: roads.generatedAt,
      };
      return { ...cleanLeg, roadGeometry };
    }),
  };
}
