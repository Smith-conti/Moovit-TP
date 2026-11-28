import type { Network, Stop } from "../entities/network";
import { timeSeconds } from "../routing/planner";
export type Arrival = {
  id: string;
  route_id: string;
  stop_id: string;
  observed_at: string;
  expected_at: string;
  valid_until: string;
  source: string;
  is_demo: boolean;
};
export type ServiceAlert = {
  id: string;
  title: string;
  description: string;
  line_id: string | null;
  stop_id: string | null;
  starts_at: string;
  ends_at: string;
  is_demo: boolean;
};
export type ServiceSnapshot = {
  arrivals: Arrival[];
  alerts: ServiceAlert[];
  updatedAt: string;
};
export type Departure = {
  routeId: string;
  lineId: string;
  time: number;
  dayOffset: number;
  kind: "scheduled" | "realtime" | "simulated";
  source: string;
  observedAt?: string;
  validUntil?: string;
};
export function limaDateTime(date = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .format(date)
    .replace(" ", "T");
}
export const clock = (seconds: number) =>
  `${String(Math.floor(seconds / 3600)).padStart(2, "0")}:${String(Math.floor((seconds % 3600) / 60)).padStart(2, "0")}`;
export function distanceMeters(
  a: Pick<Stop, "latitude" | "longitude">,
  b: Pick<Stop, "latitude" | "longitude">,
) {
  if (a.latitude === null || a.longitude === null || b.latitude === null || b.longitude === null) return Infinity;
  const rad = (n: number) => (n * Math.PI) / 180;
  const x =
    Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) *
      Math.cos(rad(b.latitude)) *
      Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return (
    6371000 *
    2 *
    Math.atan2(Math.sqrt(Math.min(1, x)), Math.sqrt(Math.max(0, 1 - x)))
  );
}
export function nearbyStops(
  stops: Stop[],
  point: Pick<Stop, "latitude" | "longitude">,
  radius = 1500,
) {
  return stops
    .map((stop) => ({ ...stop, distance: distanceMeters(stop, point) }))
    .filter((stop) => stop.distance <= radius)
    .sort((a, b) => a.distance - b.distance);
}
export function stopTimetable(
  network: Network,
  stopId: string,
  routeId?: string,
): Departure[] {
  return network.routeStops
    .filter((s) => s.stop_id === stopId && (!routeId || s.route_id === routeId))
    .flatMap((stop) => {
      const route = network.routes.find((r) => r.id === stop.route_id);
      if (!route) return [];
      return network.schedules
        .filter((s) => s.route_id === route.id)
        .flatMap((s) => {
          const time = timeSeconds(s.departure_time) + stop.elapsed_seconds;
          return time < 86400
            ? [
                {
                  routeId: route.id,
                  lineId: route.line_id,
                  time,
                  dayOffset: 0,
                  kind: "scheduled" as const,
                  source: "Horario programado · simulado",
                },
              ]
            : [];
        });
    })
    .sort((a, b) => a.time - b.time);
}
export function nextDepartures(
  network: Network,
  stopId: string,
  arrivals: Arrival[],
  now = new Date(),
  limit = 6,
): Departure[] {
  const local = limaDateTime(now),
    seconds = timeSeconds(local.slice(11));
  const scheduled = stopTimetable(network, stopId);
  const rows = [
    ...scheduled.filter((s) => s.time >= seconds),
    ...scheduled.map((s) => ({ ...s, dayOffset: 1 })),
  ];
  const fresh = arrivals.filter(
    (a) =>
      a.stop_id === stopId &&
      a.source.trim() &&
      Number.isFinite(Date.parse(a.expected_at)) &&
      Date.parse(a.observed_at) <= now.getTime() &&
      Date.parse(a.valid_until) > now.getTime() &&
      Date.parse(a.expected_at) >= now.getTime(),
  );
  for (const observation of fresh) {
    const route = network.routes.find((r) => r.id === observation.route_id);
    if (!route) continue;
    const expected = limaDateTime(new Date(observation.expected_at));
    const expectedDay = expected.slice(0, 10),
      today = local.slice(0, 10),
      tomorrow = limaDateTime(new Date(now.getTime() + 86400000)).slice(0, 10);
    if (expectedDay !== today && expectedDay !== tomorrow) continue;
    const dayOffset = expectedDay === today ? 0 : 1,
      time = timeSeconds(expected.slice(11));
    const duplicate = rows.findIndex(
      (s) =>
        s.routeId === route.id &&
        s.dayOffset === dayOffset &&
        Math.abs(s.time - time) <= 300 &&
        s.kind === "scheduled",
    );
    if (duplicate >= 0) rows.splice(duplicate, 1);
    rows.push({
      routeId: route.id,
      lineId: route.line_id,
      time,
      dayOffset,
      kind: observation.is_demo ? "simulated" : "realtime",
      source: observation.source,
      observedAt: observation.observed_at,
      validUntil: observation.valid_until,
    });
  }
  return rows
    .sort(
      (a, b) => a.dayOffset * 86400 + a.time - (b.dayOffset * 86400 + b.time),
    )
    .slice(0, limit);
}
export function relevantAlerts(
  alerts: ServiceAlert[],
  lineIds: string[],
  stopIds: string[],
  now = new Date(),
) {
  return alerts.filter(
    (a) =>
      Date.parse(a.starts_at) <= now.getTime() &&
      Date.parse(a.ends_at) > now.getTime() &&
      ((!a.line_id && !a.stop_id) ||
        Boolean(a.line_id && lineIds.includes(a.line_id)) ||
        Boolean(a.stop_id && stopIds.includes(a.stop_id))),
  );
}
