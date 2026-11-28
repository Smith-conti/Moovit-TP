import { notFound } from "next/navigation";
import { getNetwork } from "@/features/network/repository";
import { getFavorites } from "@/features/favorites/repository";
import { serviceOrUnavailable } from "@/features/service/repository";
import { attachRoadGeometry } from "@/features/planner/road-geometry";
import type { Journey } from "@/domain/routing/planner";
import { LineDetailView } from "@/features/lines/line-detail";
import { cuscoOperators } from "@/data/cusco-operators";
import { PublishedLineDetailView } from "@/features/lines/published-line-detail";
import { getStopMapPositions } from "@/features/planner/published-geometry";
export const dynamic = "force-dynamic";
export default async function LineDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [network, favorites, service] = await Promise.all([
    getNetwork(),
    getFavorites().catch(() => []),
    serviceOrUnavailable(),
  ]);
  const referenceLine = network.lines.find((line) => line.id === id || line.code.toUpperCase() === id.toUpperCase());
  if (!referenceLine) notFound();
  const lineId = referenceLine.id;
  const shapes: Record<string, Journey> = {};
  for (const r of network.routes.filter((r) => r.line_id === lineId)) {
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
  const operator = cuscoOperators.find((operator) => operator.code === referenceLine.code);
  if (operator) {
    const routes = network.routes.filter((route) => route.line_id === lineId);
    const routeStops = network.routeStops.filter((stop) => routes.some((route) => route.id === stop.route_id));
    const scoped = { ...network, lines: [referenceLine], routes, routeStops, stops: network.stops.filter((stop) => routeStops.some((item) => item.stop_id === stop.id)), schedules: network.schedules.filter((schedule) => routes.some((route) => route.id === schedule.route_id)) };
    return <PublishedLineDetailView network={scoped} lineId={lineId} saved={favorites.some((favorite) => favorite.line_id === lineId)} routeShapes={shapes} mapPositions={getStopMapPositions(scoped)} hours={operator.hours} note={operator.note} initial={service.snapshot} />;
  }
  return (
    <LineDetailView
      network={network}
      lineId={lineId}
      saved={favorites.some((f) => f.line_id === lineId)}
      routeShapes={shapes}
      initial={service.snapshot}
      initialError={service.serviceError}
    />
  );
}
