import type { Network } from "../entities/network";
export type Leg = {
  routeId: string;
  scheduleId: string;
  from: string;
  to: string;
  departure: number;
  arrival: number;
  stopIds: string[];
  roadGeometry?: {
    coordinates: [number, number][][];
    distanceMeters: number;
    roadNames: string[];
    source: string;
    generatedAt: string;
  };
};
export type Journey = {
  legs: Leg[];
  arrival: number;
  durationSeconds: number;
  transfers: number;
};
export function timeSeconds(time: string) {
  const [h, m, s = 0] = time.split(":").map(Number);
  return h * 3600 + m * 60 + s;
}
// Earliest-arrival search. Boarding creates a complete ride to every downstream stop.
// State includes the last route so the transfer buffer never applies to initial boarding.
export function planAlternatives(
  network: Network,
  origin: string,
  destination: string,
  departure: number,
  limit = 3,
): Journey[] {
  if (
    !network.stops.some((s) => s.id === origin) ||
    !network.stops.some((s) => s.id === destination) ||
    origin === destination ||
    !Number.isFinite(departure) ||
    departure < 0 ||
    departure >= 86400
  )
    throw new Error("Entrada inválida");
  type State = { stop: string; time: number; legs: Leg[]; visited: string[] };
  const queue: State[] = [
    { stop: origin, time: departure, legs: [], visited: [origin] },
  ];
  const best = new Map<string, number>();
  const results: Journey[] = [];
  const signatures = new Set<string>();
  const count = Math.max(1, Math.min(3, Math.floor(limit)));
  while (queue.length) {
    queue.sort((a, b) => a.time - b.time || a.legs.length - b.legs.length);
    const current = queue.shift()!;
    if (current.stop === destination) {
      const signature = current.legs
        .map((l) => `${l.routeId}:${l.from}:${l.to}`)
        .join("|");
      if (signatures.has(signature)) continue;
      signatures.add(signature);
      results.push({
        legs: current.legs,
        arrival: current.time,
        durationSeconds: current.time - departure,
        transfers: current.legs.length - 1,
      });
      if (results.length === count) break;
      continue;
    }
    const key = `${current.stop}:${current.legs.map((l) => `${l.routeId}:${l.from}:${l.to}`).join("|")}`;
    if ((best.get(key) ?? Infinity) <= current.time) continue;
    best.set(key, current.time);
    for (const route of network.routes) {
      // A complete ride already reaches every downstream stop: do not split it
      // into fake transfers on the same route or reboard a route later in a cycle.
      if (current.legs.some((l) => l.routeId === route.id)) continue;
      const ordered = network.routeStops
        .filter((s) => s.route_id === route.id)
        .sort((a, b) => a.sequence - b.sequence);
      const index = ordered.findIndex((s) => s.stop_id === current.stop);
      if (index < 0) continue;
      const ready = current.time + (current.legs.length ? 300 : 0);
      const schedule = network.schedules
        .filter(
          (s) =>
            s.route_id === route.id &&
            timeSeconds(s.departure_time) + ordered[index].elapsed_seconds >=
              ready,
        )
        .sort(
          (a, b) =>
            timeSeconds(a.departure_time) - timeSeconds(b.departure_time),
        )[0];
      if (!schedule) continue;
      const base = timeSeconds(schedule.departure_time);
      for (let j = index + 1; j < ordered.length; j++) {
        const traversed = ordered.slice(index + 1, j + 1).map((s) => s.stop_id);
        if (traversed.some((id) => current.visited.includes(id))) break;
        const arrival = base + ordered[j].elapsed_seconds;
        if (arrival >= 86400) continue;
        queue.push({
          stop: ordered[j].stop_id,
          time: arrival,
          visited: [...current.visited, ...traversed],
          legs: [
            ...current.legs,
            {
              routeId: route.id,
              scheduleId: schedule.id,
              from: current.stop,
              to: ordered[j].stop_id,
              departure: base + ordered[index].elapsed_seconds,
              arrival,
              stopIds: ordered.slice(index, j + 1).map((s) => s.stop_id),
            },
          ],
        });
      }
    }
  }
  return results.sort(
    (a, b) => a.arrival - b.arrival || a.transfers - b.transfers,
  );
}
export function plan(
  network: Network,
  origin: string,
  destination: string,
  departure: number,
): Journey | null {
  return (
    planAlternatives(network, origin, destination, departure, 1)[0] ?? null
  );
}
