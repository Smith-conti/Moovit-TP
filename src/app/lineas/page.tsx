import Link from "next/link";
import { getNetwork } from "@/features/network/repository";
import { isConfigured } from "@/lib/supabase/server";
import { FavoriteButton } from "@/features/favorites/favorite-button";
import { getFavorites } from "@/features/favorites/repository";
import { PageHeading } from "@/components/layout/page-heading";
import { BusFront, Route, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
export const dynamic = "force-dynamic";
export default async function Lines({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  if (!isConfigured())
    return (
      <main>
        <h1>Líneas</h1>
        <p className="notice">
          Configura Supabase siguiendo el README para consultar el catálogo.
        </p>
      </main>
    );
  const n = await getNetwork();
  const favorites = await getFavorites();
  const { q = "" } = await searchParams;
  const lines = n.lines.filter((l) =>
    `${l.code} ${l.name}`
      .toLocaleLowerCase("es")
      .includes(q.toLocaleLowerCase("es")),
  );
  return (
    <main>
      <PageHeading
        eyebrow="EXPLORA LA RED"
        title="Líneas de Cusco"
        description="Encuentra tu conexión y descubre sus paradas, recorridos y horarios. Las conexiones de esta red son de prueba."
        icon="lines"
      >
        <span className="metric-pill">
          <BusFront size={18} />
          <strong>{n.lines.length}</strong> conexiones
        </span>
      </PageHeading>
      <form className="search-form">
        <div className="flex-1">
          <label htmlFor="line-search">Buscar línea por nombre o código</label>
          <div className="search-box">
            <Search size={17} aria-hidden="true" />
            <input
              id="line-search"
              name="q"
              defaultValue={q}
              maxLength={100}
              placeholder="Por ejemplo: D2 o Cultura"
            />
          </div>
        </div>
        <Button>Buscar</Button>
      </form>
      <div className="section-toolbar">
        <p>
          {lines.length}{" "}
          {lines.length === 1
            ? "conexión disponible"
            : "conexiones disponibles"}
        </p>
        <p>Horarios programados · Todos los días</p>
      </div>
      {lines.length === 0 && (
        <p className="notice mt-5">No se encontraron líneas.</p>
      )}
      <div className="grid-cards">
        {lines.map((l) => (
          <article
            className="panel line-card"
            key={l.id}
            style={{ borderTopColor: l.color }}
          >
            <Link className="card-link" href={`/lineas/${l.id}`}>
              <div className="card-top">
                <span className="line-code" style={{ background: l.color }}>
                  {l.code}
                </span>
                <span
                  className="card-top-icon"
                  style={{ background: l.color + "12", color: l.color }}
                >
                  <BusFront size={21} strokeWidth={1.6} />
                </span>
              </div>
              <h2>{l.name}</h2>
              <p className="muted">Ver paradas, sentidos y horarios</p>
              <div className="card-meta">
                <span>
                  <Route size={14} />
                  {n.routes.filter((r) => r.line_id === l.id).length} sentidos
                </span>
                <span>
                  <MapPin size={14} />
                  {
                    new Set(
                      n.routeStops
                        .filter((s) =>
                          n.routes.some(
                            (r) => r.id === s.route_id && r.line_id === l.id,
                          ),
                        )
                        .map((s) => s.stop_id),
                    ).size
                  }{" "}
                  puntos
                </span>
              </div>
            </Link>
            <div className="card-action">
              <FavoriteButton
                key={`${l.id}:${favorites.some((f) => f.line_id === l.id)}`}
                kind="line"
                targetId={l.id}
                saved={favorites.some((f) => f.line_id === l.id)}
              />
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
