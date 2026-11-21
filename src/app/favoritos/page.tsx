import { isConfigured, supabaseServer } from "@/lib/supabase/server";
import Link from "next/link";
import { getFavorites } from "@/features/favorites/repository";
import { getNetwork } from "@/features/network/repository";
import { FavoriteButton } from "@/features/favorites/favorite-button";
import { LogoutButton } from "@/features/auth/account-menu";
import { serviceOrUnavailable } from "@/features/service/repository";
import { AlertCenter } from "@/features/service/alert-center";
import { PageHeading } from "@/components/layout/page-heading";
import { Heart, MapPin, BusFront, LockKeyhole } from "lucide-react";
export const dynamic = "force-dynamic";
export default async function Favorites() {
  if (!isConfigured())
    return (
      <main>
        <PageHeading
          eyebrow="TU RED PERSONAL"
          title="Tus favoritos"
          description="Tus conexiones de siempre, listas para tu próximo viaje."
          icon="heart"
        />
        <p className="notice">
          Configura Supabase para habilitar las cuentas de usuario.
        </p>
      </main>
    );
  const db = await supabaseServer();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user)
    return (
      <main>
        <PageHeading
          eyebrow="TU RED PERSONAL"
          title="Tus favoritos"
          description="Guarda los lugares y conexiones que más usas."
          icon="heart"
        />
        <section className="panel empty-state">
          <span className="empty-state-icon">
            <LockKeyhole size={32} strokeWidth={1.4} />
          </span>
          <h2>Un espacio para tus próximos viajes</h2>
          <p className="muted mb-6">
            Inicia sesión para guardar tus líneas y paradas.
          </p>
          <Link
            href="/login"
            className="inline-block rounded-xl bg-teal-800 text-white px-5 py-3"
          >
            Iniciar sesión o crear cuenta
          </Link>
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
    <main>
      <PageHeading
        eyebrow="TU RED PERSONAL"
        title="Tus favoritos"
        description="Tus líneas y lugares de siempre, a un toque. Revisa sus horarios y mantente al tanto de sus avisos."
        icon="heart"
      >
        <span className="metric-pill">
          <Heart size={18} />
          <strong>{favorites.length}</strong> guardados
        </span>
      </PageHeading>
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
      {favorites.length === 0 ? (
        <div className="panel empty-state">
          <span className="empty-state-icon">
            <Heart size={36} strokeWidth={1.3} />
          </span>
          <h2>Tu próxima conexión empieza aquí</h2>
          <p className="muted">
            Aún no tienes favoritos. Explora las{" "}
            <Link className="underline" href="/lineas">
              líneas
            </Link>{" "}
            o las{" "}
            <Link className="underline" href="/paradas">
              paradas
            </Link>{" "}
            y guarda las que más usas.
          </p>
        </div>
      ) : (
        <div className="grid-cards">
          {favorites.map((f) => {
            const isLine = Boolean(f.line_id);
            const target = isLine
              ? network.lines.find((l) => l.id === f.line_id)
              : network.stops.find((s) => s.id === f.stop_id);
            return (
              <article className="panel favorite-card" key={f.id}>
                {isLine ? (
                  <BusFront size={25} strokeWidth={1.5} />
                ) : (
                  <MapPin size={25} strokeWidth={1.5} />
                )}
                <p className="eyebrow mb-3">{isLine ? "LÍNEA" : "PARADA"}</p>
                <h2>{target?.name ?? "Registro no disponible"}</h2>
                {isLine && (
                  <Link
                    className="underline text-teal-800"
                    href={`/lineas/${f.line_id}`}
                  >
                    Ver recorrido y horarios
                  </Link>
                )}
                {!isLine && (
                  <Link
                    className="underline text-teal-800"
                    href={`/paradas?q=${encodeURIComponent(target?.name ?? "")}`}
                  >
                    Ver líneas y próximas llegadas
                  </Link>
                )}
                <FavoriteButton
                  kind={isLine ? "line" : "stop"}
                  targetId={f.line_id ?? f.stop_id}
                  saved
                />
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
