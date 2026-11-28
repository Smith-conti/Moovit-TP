export type Stop = {
  id: string;
  name: string;
  publicName?: string;
  latitude: number | null;
  longitude: number | null;
  coordinateMeaning?: string;
  mapSourceUrl?: string;
};
export type Line = { id: string; code: string; name: string; color: string };
export type Route = {
  id: string; line_id: string; name: string;
  sourceUrl?: string;
  referenceKey?: string;
  service?: { start: number; end: number; headwaySeconds: number; hoursConfirmed: boolean };
};
export type RouteStop = {
  route_id: string;
  stop_id: string;
  sequence: number;
  elapsed_seconds: number;
};
export type Schedule = { id: string; route_id: string; departure_time: string };
export type Network = {
  stops: Stop[];
  lines: Line[];
  routes: Route[];
  routeStops: RouteStop[];
  schedules: Schedule[];
  provenance?: "published-reference";
};

export function hasCoordinates<T extends { latitude: number | null; longitude: number | null }>(point: T): point is T & { latitude: number; longitude: number } {
  return point.latitude !== null && point.longitude !== null && Number.isFinite(point.latitude) && Number.isFinite(point.longitude);
}
