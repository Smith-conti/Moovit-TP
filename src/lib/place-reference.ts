import places from "@/data/cusco-places.json";
import type { Stop } from "@/domain/entities/network";
export function placeReference(stop: Stop) {
  if (stop.latitude === null || stop.longitude === null) return undefined;
  return places.stops.find(
    (s) =>
      s.id === stop.id &&
      s.name === stop.name &&
      Math.abs(s.latitude - stop.latitude!) < 0.0000001 &&
      Math.abs(s.longitude - stop.longitude!) < 0.0000001,
  );
}
