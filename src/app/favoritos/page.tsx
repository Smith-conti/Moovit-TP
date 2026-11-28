import { isConfigured, supabaseServer } from "@/lib/supabase/server";
import Link from "next/link";
import { getFavorites } from "@/features/favorites/repository";
import { getNetwork } from "@/features/network/repository";
import { FavoriteButton } from "@/features/favorites/favorite-button";
import { LogoutButton } from "@/features/auth/account-menu";
import { serviceOrUnavailable } from "@/features/service/repository";
import { AlertCenter } from "@/features/service/alert-center";
import { PageHeading } from "@/components/layout/page-heading";
import { LockKeyhole } from "lucide-react";
import { SavedFavoriteCard } from "@/features/favorites/saved-favorite-card";
import { LocalFavorites } from "@/features/favorites/local-favorites";
import { buildCuscoNetwork } from "@/features/network/cusco-network";
export const dynamic = "force-dynamic";
export default async function Favorites() {
  if (!isConfigured())
    return (
      <main className="favorites-page">
        <PageHeading
          title="Tus favoritos"
          icon="heart"
        />
        <LocalFavorites network={buildCuscoNetwork()} />
      </main>
    );
  const db = await supabaseServer();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user)
    return (
      <main className="favorites-page">
        <PageHeading
          title="Tus favoritos"
          icon="heart"
        />
        <LocalFavorites network={buildCuscoNetwork()} />
        <section className="favorites-signin">
          <LockKeyhole size={22} aria-hidden="true" /><div><h2>Tu cuenta</h2><p>Inicia sesión para consultar los favoritos de tu cuenta.</p></div>
          <Link href="/login">Iniciar sesión o crear cuenta</Link>
        </section>
      </main>
    );
  const [favorites, network, admin, service] = await Promise.all([
    getFavorites(),
    getNetwork(),
    db.rpc("is_admin"),
    serviceOrUnavailable(),
  ]);
  return (
    <main className="favorites-page">
      <PageHeading
        title="Tus favoritos"
        icon="heart"
      />
      <details className="favorites-account">
        <summary>Cuenta y sesión</summary>
      <div className="account-strip">
        <div className="account-identity">
          <span className="account-avatar" aria-hidden="true">
            {user.email?.[0]?.toUpperCase() ?? "C"}
          </span>
          <p className="muted">Sesión iniciada como {user.email}</p>
        </div>
        <div className="flex items-center gap-4">
          {admin.data === true && (
            <Link href="/admin" className="text-teal-800 underline">
              Administrar red
            </Link>
          )}
          <LogoutButton />
        </div>
      </div>
      </details>
      <LocalFavorites network={network} />
      {favorites.length > 0 && (
        <AlertCenter
          network={network}
          initial={service.snapshot}
          initialError={service.serviceError}
          personal
          lineIds={[
            ...new Set([
              ...favorites.flatMap((f) => (f.line_id ? [f.line_id] : [])),
              ...network.routes
                .filter((r) =>
                  network.routeStops.some(
                    (s) =>
                      s.route_id === r.id &&
                      favorites.some((f) => f.stop_id === s.stop_id),
                  ),
                )
                .map((r) => r.line_id),
            ]),
          ]}
          stopIds={favorites.flatMap((f) => (f.stop_id ? [f.stop_id] : []))}
        />
      )}
      <section className="favorites-collection" aria-label="Favoritos de tu cuenta"><div className="favorites-collection-heading"><div><h2>Favoritos de tu cuenta</h2><p>Guardados con tu sesión.</p></div><span className="favorites-count">{favorites.length} guardados</span></div>
      {favorites.length === 0 ? <p className="favorites-account-empty">No tienes favoritos asociados a esta cuenta.</p> : (
        <div className="favorites-saved-grid">
          {favorites.map((f) => {
            const isLine = Boolean(f.line_id);
            const target = isLine
              ? network.lines.find((l) => l.id === f.line_id)
              : network.stops.find((s) => s.id === f.stop_id);
            return (
              <SavedFavoriteCard key={f.id} kind={isLine ? "line" : "stop"} name={target?.name ?? "Registro no disponible"} href={isLine ? `/lineas/${f.line_id}` : `/paradas?q=${encodeURIComponent(target?.name ?? "")}`}>
                <FavoriteButton
                  kind={isLine ? "line" : "stop"}
                  targetId={f.line_id ?? f.stop_id}
                  saved
                />
              </SavedFavoriteCard>
            );
          })}
        </div>
      )}</section>
    </main>
  );
}
