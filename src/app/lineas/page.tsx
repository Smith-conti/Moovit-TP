import Link from "next/link";
import { getNetwork } from "@/features/network/repository";
import { isConfigured } from "@/lib/supabase/server";
import { FavoriteButton } from "@/features/favorites/favorite-button";
import { getFavorites } from "@/features/favorites/repository";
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
      <p className="eyebrow">EXPLORA LA RED</p>
      <h1>Líneas de Cusco</h1>
      <p className="muted">
        Conexiones de prueba entre lugares de la ciudad. No corresponden a
        operadores verificados.
      </p>
      <form className="flex gap-3 max-w-lg mt-6">
        <div className="flex-1">
          <label htmlFor="line-search">Buscar línea por nombre o código</label>
          <input id="line-search" name="q" defaultValue={q} maxLength={100} />
        </div>
        <button className="self-end rounded-xl bg-teal-800 text-white px-5 py-3">
          Buscar
        </button>
      </form>
      {lines.length === 0 && (
        <p className="notice mt-5">No se encontraron líneas.</p>
      )}
      <div className="grid-cards">
        {lines.map((l) => (
          <article className="panel" key={l.id}>
            <Link href={`/lineas/${l.id}`}>
              <span className="line-code" style={{ background: l.color }}>
                {l.code}
              </span>
              <h2>{l.name}</h2>
              <p className="muted">Ver paradas, sentidos y horarios</p>
            </Link>
            <FavoriteButton
              key={`${l.id}:${favorites.some((f) => f.line_id === l.id)}`}
              kind="line"
              targetId={l.id}
              saved={favorites.some((f) => f.line_id === l.id)}
            />
          </article>
        ))}
      </div>
    </main>
  );
}
