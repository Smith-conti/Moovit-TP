import { getNetwork } from "@/features/network/repository";
import { isConfigured } from "@/lib/supabase/server";
import { getFavorites } from "@/features/favorites/repository";
import { serviceOrUnavailable } from "@/features/service/repository";
import { StopsView } from "@/features/stops/stops-view";
export const dynamic = "force-dynamic";
export default async function Stops({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  if (!isConfigured())
    return (
      <main>
        <h1>Paradas</h1>
        <p className="notice">
          Configura Supabase siguiendo el README para consultar las paradas.
        </p>
      </main>
    );
  const [network, favorites, service, params] = await Promise.all([
    getNetwork(),
    getFavorites(),
    serviceOrUnavailable(),
    searchParams,
  ]);
  return (
    <StopsView
      network={network}
      savedIds={favorites.flatMap((f) => (f.stop_id ? [f.stop_id] : []))}
      initial={service.snapshot}
      initialError={service.serviceError}
      initialSearch={params.q ?? ""}
    />
  );
}
