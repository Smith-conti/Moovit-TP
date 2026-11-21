import { notFound } from "next/navigation";
import { getNetwork } from "@/features/network/repository";
import { getFavorites } from "@/features/favorites/repository";
import { serviceOrUnavailable } from "@/features/service/repository";
import { attachRoadGeometry } from "@/features/planner/road-geometry";
import type { Journey } from "@/domain/routing/planner";
import { LineDetailView } from "@/features/lines/line-detail";
export const dynamic = "force-dynamic";
export default async function LineDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [network, favorites, service] = await Promise.all([
    getNetwork(),
    getFavorites(),
    serviceOrUnavailable(),
  ]);
  if (!network.lines.some((l) => l.id === id)) notFound();
  const shapes: Record<string, Journey> = {};
  for (const r of network.routes.filter((r) => r.line_id === id)) {
    const stops = network.routeStops
      .filter((s) => s.route_id === r.id)
      .sort((a, b) => a.sequence - b.sequence);
    if (stops.length < 2) continue;
    shapes[r.id] = attachRoadGeometry(network, {
      legs: [
        {
          routeId: r.id,
          scheduleId: "",
          from: stops[0].stop_id,
          to: stops.at(-1)!.stop_id,
          departure: 0,
          arrival: stops.at(-1)!.elapsed_seconds,
          stopIds: stops.map((s) => s.stop_id),
        },
      ],
      arrival: stops.at(-1)!.elapsed_seconds,
      durationSeconds: stops.at(-1)!.elapsed_seconds,
      transfers: 0,
    })!;
  }
  return (
    <LineDetailView
      network={network}
      lineId={id}
      saved={favorites.some((f) => f.line_id === id)}
      routeShapes={shapes}
      initial={service.snapshot}
      initialError={service.serviceError}
    />
  );
}
