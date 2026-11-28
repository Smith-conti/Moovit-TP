import { getNetwork } from "@/features/network/repository";
import { getFavorites } from "@/features/favorites/repository";
import { serviceOrUnavailable } from "@/features/service/repository";
import { StopsView } from "@/features/stops/stops-view";
import { getStopMapPositions } from "@/features/planner/published-geometry";
export const dynamic = "force-dynamic";
export default async function Stops({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [network, favorites, service, params] = await Promise.all([
    getNetwork(),
    getFavorites().catch(() => []),
    serviceOrUnavailable(),
    searchParams,
  ]);
  return (
    <StopsView
      network={network}
      mapPositions={getStopMapPositions(network)}
      savedIds={favorites.flatMap((f) => (f.stop_id ? [f.stop_id] : []))}
      initial={service.snapshot}
      initialError={service.serviceError}
      initialSearch={params.q ?? ""}
    />
  );
}
