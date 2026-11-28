import { PlannerView } from "@/features/planner/planner-view";
import { getNetwork } from "@/features/network/repository";
import { serviceOrUnavailable } from "@/features/service/repository";
import { getFavorites } from "@/features/favorites/repository";
import { limaDateTime } from "@/domain/services/transit";
export const dynamic = "force-dynamic";
export default async function Home({ searchParams }: { searchParams?: Promise<{ origin?: string; destination?: string }> }) {
  const selection = await searchParams;
  let network = null;
  let service: Awaited<ReturnType<typeof serviceOrUnavailable>> | undefined;
  let favoriteStopIds: string[] = [];
  let error: string | undefined;
  try {
    const [n, s, f] = await Promise.all([
      getNetwork(),
      serviceOrUnavailable(),
      getFavorites().catch(() => []),
    ]);
    network = n;
    service = s;
    favoriteStopIds = f.flatMap((f) => (f.stop_id ? [f.stop_id] : []));
  } catch (e) {
    error = e instanceof Error ? e.message : "No se pudo cargar la red.";
  }
  return (
    <PlannerView
      network={network}
      initialOrigin={selection?.origin}
      initialDestination={selection?.destination}
      initialDeparture={limaDateTime()}
      error={error}
      favoriteStopIds={favoriteStopIds}
      service={service?.snapshot}
      serviceError={service?.serviceError}
    />
  );
}
