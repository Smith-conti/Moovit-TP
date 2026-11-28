import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpRight, BusFront, Clock3 } from "lucide-react";
import { cuscoOperators, municipalRegistry, researchedOn, searchCuscoOperators } from "@/data/cusco-operators";
import { buildCuscoNetwork } from "@/features/network/cusco-network";
import { FavoriteButton } from "@/features/favorites/favorite-button";
import { lineDirection } from "./directions";

export function OperatorCatalog({ query = "", code }: { query?: string; code?: string }) {
  const lines = code ? cuscoOperators.filter((line) => line.code === code) : searchCuscoOperators(query);
  const network = buildCuscoNetwork();
  return <section className="panel mt-6" aria-label="Colectivos de Cusco">
    <h2>Colectivos de Cusco: rutas publicadas</h2>
    <p className="muted mt-3">Consulta por nombre, código o parada. Investigación: {researchedOn}. Identidad y código contrastados con el <a className="underline" href={municipalRegistry} target="_blank" rel="noreferrer">registro municipal</a>; recorridos y horarios referenciales de Moovit.</p>
    <p className="notice mt-4">20 recorridos completos disponibles en el <Link href="/" className="underline">planificador de viajes</Link>. Duraciones y esperas estimadas; confirma el punto de embarque. Sin seguimiento en vivo.</p>
    {lines.length === 0 && <p role="status" className="mt-4">No se encontraron colectivos para esta búsqueda.</p>}
    <div className="grid-cards operator-grid mt-5">{lines.map((line) => <article key={line.code} className="panel line-card operator-card" style={{ borderTopColor: line.color }}>
      <Link className="operator-heading" href={`/lineas/${line.code}`}>
        <span className="operator-symbol" style={{ color: line.color }}><BusFront size={26} aria-hidden="true" /></span>
        <span className="operator-identity"><span className="line-code" style={{ background: line.color }}>{line.code}</span><h3>{line.name}</h3></span>
        <ArrowUpRight size={20} className="operator-open" aria-hidden="true" />
      </Link>
      <div className={`operator-hours${line.alternateSource ? " operator-hours-pending" : ""}`}><Clock3 size={18} aria-hidden="true" /><div><span className="operator-caption">Horario referencial</span><p>{line.hours.replace(" · America/Lima", "")}</p></div></div>
      <div className="operator-directions">
      {line.directions.map((direction) => {
        const route = network.routes.find((route) => route.sourceUrl === direction.url);
        const visual = route ? lineDirection(route) : { label: "Sentido", color: line.color };
        const DirectionIcon = visual.label === "Bajada" ? ArrowDown : ArrowUp;
        return <div key={direction.name} className="operator-direction"><span className="operator-direction-icon" style={{ color: visual.color }}><DirectionIcon size={18} aria-hidden="true" /></span><div><span className="operator-caption" style={{ color: visual.color }}>{visual.label}</span><p className="operator-destination">{direction.name}</p><p className="operator-stats">{direction.count} paradas <span aria-hidden="true">·</span> {direction.durationMinutes} min publicados</p></div></div>;
      })}
      </div>
      <details className="operator-information"><summary>Información del servicio</summary><p>{line.note}</p>{line.alternateSource && <a className="underline" href={line.alternateSource} target="_blank" rel="noreferrer">Contrastar horario en WikiRoutes</a>}</details>
      <div className="operator-actions"><Link className="operator-map-link" href={`/lineas/${line.code}`}>Ver mapa de la línea <ArrowUpRight size={18} aria-hidden="true" /></Link><FavoriteButton kind="line" targetId={network.lines.find((item) => item.code === line.code)!.id} /></div>
    </article>)}</div>
  </section>;
}
