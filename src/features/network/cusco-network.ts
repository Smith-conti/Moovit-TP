import { createHash } from "node:crypto";
import sequences from "@/data/cusco-route-sequences.json";
import { cuscoOperators } from "@/data/cusco-operators";
import landmarks from "@/data/cusco-places.json";
import type { Network, Stop } from "@/domain/entities/network";

const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
// Only explicit, recognizable names are interchange candidates. Generic names
// remain route occurrences, even when their spelling happens to be identical.
const interchanges = new Set([
  "Universidad Andina", "Hospital Regional", "Universidad San Antonio Abad",
  "Plaza San Francisco", "Plazoleta Santa Ana", "Arcopata", "Correo",
  "Puente Rosario", "Limacpampa", "Garcilaso", "Wanchaq", "Almagro",
  "Magisterio", "Marcavalle", "Santa Úrsula", "Aeropuerto", "Hilario Mendivil",
  "Coliseo Uriel Garcia", "Mercado De Frutas", "Confraternidad", "Meloq",
  "Humberto Vidal Unda, 535", "Avenida Apurimac, 595", "Calle Maruri, 226",
  "Calle Santa Clara, 473", "Concevidayoc, 127", "Concevidayoc, 192a",
].map(normalize));
const landmarkAliases: Record<string, string> = {
  "hospital regional": "Hospital Regional del Cusco",
  "universidad san antonio abad": "UNSAAC – Ciudad Universitaria",
  "limacpampa": "Plaza Limacpampa Grande",
};
const uuid = (prefix: string, key: string) => `${prefix}-0000-4000-8000-${createHash("sha256").update(key).digest("hex").slice(0, 12)}`;

export function buildCuscoNetwork(): Network {
  const network: Network = { stops: [], lines: [], routes: [], routeStops: [], schedules: [], provenance: "published-reference" };
  const stopMap = new Map<string, Stop>();
  for (const entry of sequences.routes) {
    const operator = cuscoOperators.find((line) => line.code === entry.code)!;
    const lineId = uuid("60000000", entry.code);
    network.lines.push({ id: lineId, code: operator.code, name: operator.name, color: operator.color });
    for (const [directionIndex, direction] of entry.directions.entries()) {
      const routeId = uuid("61000000", `${entry.code}:${directionIndex}`);
      network.routes.push({
        id: routeId, line_id: lineId, name: `${entry.code} · ${operator.name} → ${direction.name}`,
        sourceUrl: direction.sourceUrl,
        referenceKey: `${entry.code}:${directionIndex}`,
        service: {
          start: (entry.code === "RTU-05" ? 6 : entry.code === "RTU-23" ? 5.5 : 5) * 3600,
          // Batman's closing hour is disputed; use only the common published
          // morning window and explicitly flag it as unconfirmed.
          end: (entry.code === "RTU-23" ? 10.5 : 22) * 3600,
          headwaySeconds: 600, hoursConfirmed: entry.code !== "RTU-23",
        },
      });
      const used = new Set<string>();
      direction.stops.forEach((name, index) => {
        const normalized = normalize(name);
        const shared = interchanges.has(normalized) && !used.has(normalized);
        const key = shared ? normalized : `${entry.code}:${directionIndex}:${index}:${normalized}`;
        used.add(normalized);
        const id = uuid("70000000", key);
        if (!stopMap.has(id)) {
          const landmarkName = landmarkAliases[normalized] ?? name;
          const landmark = landmarks.stops.find((stop) => normalize(stop.name) === normalize(landmarkName));
          stopMap.set(id, {
            publicName: name,
            id, name: shared ? name : `${name} · ${operator.name} → ${direction.name} · parada ${index + 1}`,
            latitude: landmark?.latitude ?? null, longitude: landmark?.longitude ?? null,
            coordinateMeaning: landmark ? "Referencia OSM del lugar; embarque por confirmar" : "Sin coordenadas de embarque verificadas",
          });
        }
        network.routeStops.push({ route_id: routeId, stop_id: id, sequence: index,
          // Published total duration, distributed uniformly. An explicit model,
          // not measured segment travel time or an operator departure table.
          elapsed_seconds: Math.round(index * direction.durationMinutes * 60 / (direction.count - 1)),
        });
      });
    }
  }
  network.stops = [...stopMap.values()].sort((a, b) => a.name.localeCompare(b.name, "es"));
  return network;
}
