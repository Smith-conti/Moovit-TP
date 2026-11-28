import type { Network, Stop } from "../entities/network";

export const stopDisplayName = (stop: Stop) => stop.publicName ?? stop.name.replace(/ · .*→.* · parada \d+$/u, "");
const normalize = (name: string) => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es").replace(/\s+/g, " ").trim();
export type StopOption = { id: string; name: string; stopIds: string[] };

// Group the boarding choices, not the transit graph. Selecting a name searches
// its occurrences without inventing transfers between distinct stops.
export function stopOptions(network: Network): StopOption[] {
  const groups = new Map<string, StopOption>();
  for (const stop of network.stops) {
    const name = stopDisplayName(stop);
    const key = normalize(name);
    if (!key || key === "no name") continue;
    const group = groups.get(key);
    if (group) group.stopIds.push(stop.id);
    else groups.set(key, { id: stop.id, name, stopIds: [stop.id] });
  }
  return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, "es"));
}

export function stopCandidates(options: StopOption[], selectedId: string): string[] {
  return options.find((option) => option.stopIds.includes(selectedId))?.stopIds ?? [selectedId];
}
