import type { Network } from "../entities/network";
import type { StopOption } from "./stop-options";

// Shared with the journey search: three rides allow at most two transfers.
export const MAX_JOURNEY_RIDES = 3;
export function connectionIndex(network: Network): string[][] {
  return network.routes.map((route) => network.routeStops
    .filter((stop) => stop.route_id === route.id)
    .sort((a, b) => a.sequence - b.sequence)
    .map((stop) => stop.stop_id));
}

// Schedule-independent reachability. Use actual stop IDs for transfers; grouped
// names are allowed only at the start/end, never as invented transfer links.
export function connectedStopOptions(
  routes: string[][],
  options: StopOption[],
  selectedId: string,
  reverse = false,
): Map<string, number> {
  const selected = options.find((option) => option.id === selectedId || option.stopIds.includes(selectedId));
  if (!selected) return new Map();
  let reachable = new Map(selected.stopIds.map((id) => [id, 0]));
  const directed = reverse ? routes.map((route) => [...route].reverse()) : routes;
  for (let rides = 1; rides <= MAX_JOURNEY_RIDES; rides++) {
    const next = new Map(reachable);
    for (const route of directed) {
      let boarded = false;
      for (const stop of route) {
        if (boarded && !next.has(stop)) next.set(stop, rides);
        // Consult the preceding layer only: changing buses costs another ride.
        if (reachable.has(stop)) boarded = true;
      }
    }
    if (next.size === reachable.size) break;
    reachable = next;
  }
  const result = new Map<string, number>();
  for (const option of options) {
    if (option.id === selected.id) continue;
    const rides = Math.min(...option.stopIds.map((id) => reachable.get(id) ?? Infinity));
    if (Number.isFinite(rides) && rides > 0) result.set(option.id, rides);
  }
  return result;
}
