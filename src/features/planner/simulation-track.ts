import type { Journey } from "@/domain/routing/planner";
import { distanceMeters } from "@/domain/services/transit";
export type RoadSegment = {
  from: [number, number];
  to: [number, number];
  start: number;
  end: number;
};
export function simulationTrack(journey: Journey) {
  const segments: RoadSegment[] = [];
  let length = 0;
  for (const leg of journey.legs) {
    for (const points of leg.roadGeometry?.coordinates ?? []) {
      for (let i = 1; i < points.length; i++) {
        const from = points[i - 1],
          to = points[i];
        const distance = distanceMeters(
          { latitude: from[1], longitude: from[0] },
          { latitude: to[1], longitude: to[0] },
        );
        if (distance <= 0) continue;
        segments.push({ from, to, start: length, end: length + distance });
        length += distance;
      }
    }
  }
  return { segments, length };
}
export function simulationPosition(
  track: ReturnType<typeof simulationTrack>,
  progress: number,
): [number, number] | null {
  const distance = Math.max(0, Math.min(1, progress)) * track.length;
  const segment =
    track.segments.find((s) => s.end >= distance) ?? track.segments.at(-1);
  if (!segment) return null;
  const fraction = (distance - segment.start) / (segment.end - segment.start);
  return [
    segment.from[1] + (segment.to[1] - segment.from[1]) * fraction,
    segment.from[0] + (segment.to[0] - segment.from[0]) * fraction,
  ];
}
