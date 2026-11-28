import shapes from "@/data/cusco-route-shapes.json";
import type { Network } from "@/domain/entities/network";
import type { Leg } from "@/domain/routing/planner";
import { stopDisplayName } from "@/domain/services/stop-options";
import type { StopMapPosition } from "@/domain/entities/stop-map-position";
import { hasCoordinates } from "@/domain/entities/network";

function pointOnShape(shape: typeof shapes.shapes[number], distance: number): [number, number] {
  let right = shape.distances.findIndex((offset) => offset >= distance);
  if (right < 0) right = shape.distances.length - 1;
  if (right === 0) return [shape.coordinates[0][0], shape.coordinates[0][1]];
  const left = right - 1;
  const fraction = (distance - shape.distances[left]) / Math.max(.001, shape.distances[right] - shape.distances[left]);
  return [shape.coordinates[left][0] + fraction * (shape.coordinates[right][0] - shape.coordinates[left][0]), shape.coordinates[left][1] + fraction * (shape.coordinates[right][1] - shape.coordinates[left][1])];
}

export function getStopMapPositions(network: Network): StopMapPosition[] {
  const positions: StopMapPosition[] = [];
  const points = new Map(network.stops.map((stop) => [stop.id, stop]));
  for (const route of network.routes) {
    const shape = shapes.shapes.find((shape) => shape.key === route.referenceKey);
    if (!shape) continue;
    const ordered = network.routeStops.filter((stop) => stop.route_id === route.id).sort((a, b) => a.sequence - b.sequence);
    if (ordered.length !== shape.stopNames.length || ordered.some((stop, index) => !points.has(stop.stop_id) || normalize(stopDisplayName(points.get(stop.stop_id)!)) !== normalize(shape.stopNames[index]))) continue;
    ordered.forEach((stop, index) => {
      const [longitude, latitude] = pointOnShape(shape, shape.stopOffsets[index]);
      positions.push({ id: `${route.id}:${stop.sequence}`, stopId: stop.stop_id, routeId: route.id, sequence: stop.sequence, latitude, longitude, sourceUrl: shape.sourceUrl, approximate: true });
    });
  }
  for (const stop of network.stops.filter(hasCoordinates)) {
    if (!positions.some((point) => point.stopId === stop.id)) positions.push({ id: `place:${stop.id}`, stopId: stop.id, latitude: stop.latitude, longitude: stop.longitude, approximate: true });
  }
  return positions;
}

const normalize = (name: string) => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
export function publishedGeometry(network: Network, leg: Leg): Leg["roadGeometry"] | undefined {
  const route = network.routes.find((route) => route.id === leg.routeId);
  const shape = shapes.shapes.find((shape) => shape.key === route?.referenceKey);
  if (!shape) return undefined;
  const ordered = network.routeStops.filter((stop) => stop.route_id === leg.routeId).sort((a, b) => a.sequence - b.sequence);
  if (ordered.length !== shape.stopNames.length || ordered.some((stop, index) => {
    const point = network.stops.find((point) => point.id === stop.stop_id);
    return !point || normalize(stopDisplayName(point)) !== normalize(shape.stopNames[index]);
  })) return undefined;
  const from = ordered.findIndex((stop) => stop.stop_id === leg.from);
  const to = ordered.findIndex((stop) => stop.stop_id === leg.to);
  if (from < 0 || to <= from || leg.stopIds.join(",") !== ordered.slice(from, to + 1).map((stop) => stop.stop_id).join(",")) return undefined;
  const start = shape.stopOffsets[from], end = shape.stopOffsets[to];
  if (end - start < 0.5) return undefined;
  const pointAt = (distance: number) => pointOnShape(shape, distance);
  const coordinates: [number, number][] = [pointAt(start)];
  shape.coordinates.forEach((point, index) => {
    if (shape.distances[index] > start && shape.distances[index] < end) coordinates.push([point[0], point[1]]);
  });
  coordinates.push(pointAt(end));
  return {
    coordinates: [coordinates], distanceMeters: end - start, roadNames: [],
    source: shapes.source, sourceUrl: shape.sourceUrl, generatedAt: shape.generatedAt,
    approximate: true,
  };
}
