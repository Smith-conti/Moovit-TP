export type Stop = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
};
export type Line = { id: string; code: string; name: string; color: string };
export type Route = { id: string; line_id: string; name: string };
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
};
