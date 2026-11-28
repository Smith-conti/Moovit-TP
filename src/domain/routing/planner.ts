import type { Network } from "../entities/network";
import { MAX_JOURNEY_RIDES } from "../services/stop-connections";
export type Leg = {
  routeId: string;
  scheduleId: string;
  from: string;
  to: string;
  departure: number;
  arrival: number;
  stopIds: string[];
  displayColor?: string;
  displayLabel?: string;
  roadGeometry?: {
    coordinates: [number, number][][];
    distanceMeters: number;
    roadNames: string[];
    source: string;
    generatedAt: string;
    approximate?: boolean;
    sourceUrl?: string;
  };
};
export type Journey = {
  legs: Leg[];
  arrival: number;
  durationSeconds: number;
  transfers: number;
  estimated?: boolean;
};
export function timeSeconds(time: string) {
  const [h, m, s = 0] = time.split(":").map(Number);
  return h * 3600 + m * 60 + s;
}
// Earliest-arrival search. Boarding creates a complete ride to every downstream stop.
// State includes the last route so the transfer buffer never applies to initial boarding.
export function planAlternatives(
  network: Network,
  origin: string | string[],
  destination: string | string[],
  departure: number,
  limit = 3,
): Journey[] {
  const origins = [...new Set(typeof origin === "string" ? [origin] : origin)];
  const destinations = new Set(typeof destination === "string" ? [destination] : destination);
  if (
    !origins.length || !destinations.size ||
    ![...origins, ...destinations].every((id) => network.stops.some((s) => s.id === id)) ||
    origins.some((id) => destinations.has(id)) ||
    !Number.isFinite(departure) ||
    departure < 0 ||
    departure >= 86400
  )
    throw new Error("Entrada inválida");
  type State = { stop: string; time: number; legs: Leg[]; visited: string[] };
  // A priority heap keeps city-scale searches responsive, including queries
  // with no service. Sorting the entire frontier for every stop is quadratic.
  const queue: State[] = [];
  const earlier = (a: State, b: State) => a.time < b.time || (a.time === b.time && a.legs.length < b.legs.length);
  function enqueue(state: State) {
    queue.push(state);
    let index = queue.length - 1;
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (!earlier(queue[index], queue[parent])) break;
      [queue[parent], queue[index]] = [queue[index], queue[parent]];
      index = parent;
    }
  }
  function dequeue() {
    const first = queue[0];
    const last = queue.pop()!;
    if (queue.length) {
      queue[0] = last;
      let index = 0;
      while (index * 2 + 1 < queue.length) {
        let child = index * 2 + 1;
        if (child + 1 < queue.length && earlier(queue[child + 1], queue[child])) child++;
        if (!earlier(queue[child], queue[index])) break;
        [queue[child], queue[index]] = [queue[index], queue[child]];
        index = child;
      }
    }
    return first;
  }
  for (const stop of origins) enqueue({ stop, time: departure, legs: [], visited: [stop] });
  const best = new Map<string, number>();
  const results: Journey[] = [];
  const signatures = new Set<string>();
  const count = Math.max(1, Math.min(3, Math.floor(limit)));
  const routeData = network.routes.map((route) => ({
    route,
    ordered: network.routeStops.filter((s) => s.route_id === route.id).sort((a, b) => a.sequence - b.sequence),
    schedules: network.schedules.filter((s) => s.route_id === route.id).map((s) => ({ ...s, seconds: timeSeconds(s.departure_time) })).sort((a, b) => a.seconds - b.seconds),
  }));
  const labels = new Map<string, number[]>();
  while (queue.length) {
    const current = dequeue();
    if (destinations.has(current.stop)) {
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
        ...(network.provenance ? { estimated: true } : {}),
      });
      if (results.length === count) break;
      continue;
    }
    // Bound transfers and retain up to three useful arrival labels per state.
    // The previous unbounded path enumeration explodes on full city networks.
    if (current.legs.length >= MAX_JOURNEY_RIDES) continue;
    const labelKey = `${current.stop}:${current.legs.at(-1)?.routeId ?? "start"}:${current.legs.length}`;
    const times = labels.get(labelKey) ?? [];
    if (times.length >= count && times.at(-1)! <= current.time) continue;
    labels.set(labelKey, [...times, current.time].sort((a, b) => a - b).slice(0, count));
    const key = `${current.stop}:${current.legs.map((l) => `${l.routeId}:${l.from}:${l.to}`).join("|")}`;
    if ((best.get(key) ?? Infinity) <= current.time) continue;
    best.set(key, current.time);
    for (const { route, ordered, schedules } of routeData) {
      // A complete ride already reaches every downstream stop: do not split it
      // into fake transfers on the same route or reboard a route later in a cycle.
      if (current.legs.some((l) => l.routeId === route.id)) continue;
      const index = ordered.findIndex((s) => s.stop_id === current.stop);
      if (index < 0) continue;
      const ready = current.time + (current.legs.length ? 300 : 0);
      const schedule = schedules.find((s) => s.seconds + ordered[index].elapsed_seconds >= ready);
      let base: number;
      let scheduleId: string;
      if (route.service) {
        const service = route.service;
        const firstAtStop = service.start + ordered[index].elapsed_seconds;
        const lastAtStop = service.end + ordered[index].elapsed_seconds;
        // Model an average wait of five minutes; never invent timetable rows.
        const boarding = Math.max(firstAtStop, ready + service.headwaySeconds / 2);
        if (boarding > lastAtStop) continue;
        base = boarding - ordered[index].elapsed_seconds;
        scheduleId = `estimated:${route.id}`;
      } else {
        if (!schedule) continue;
        base = schedule.seconds;
        scheduleId = schedule.id;
      }
      for (let j = index + 1; j < ordered.length; j++) {
        const traversed = ordered.slice(index + 1, j + 1).map((s) => s.stop_id);
        if (traversed.some((id) => current.visited.includes(id))) break;
        const arrival = base + ordered[j].elapsed_seconds;
        if (arrival >= 86400) continue;
        enqueue({
          stop: ordered[j].stop_id,
          time: arrival,
          visited: [...current.visited, ...traversed],
          legs: [
            ...current.legs,
            {
              routeId: route.id,
              scheduleId,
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
