import { PlannerView } from "@/features/planner/planner-view";
import { getNetwork } from "@/features/network/repository";
import { isConfigured } from "@/lib/supabase/server";
import { serviceOrUnavailable } from "@/features/service/repository";
import { getFavorites } from "@/features/favorites/repository";
export const dynamic = "force-dynamic";
export default async function Home() {
  if (!isConfigured()) return <PlannerView network={null} />;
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
      error={error}
      favoriteStopIds={favoriteStopIds}
      service={service?.snapshot}
      serviceError={service?.serviceError}
    />
  );
}
