"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import type { Network } from "@/domain/entities/network";
import type { StopMapPosition } from "@/domain/entities/stop-map-position";
import type { Journey } from "@/domain/routing/planner";
import type { ServiceSnapshot } from "@/domain/services/transit";
import { stopDisplayName } from "@/domain/services/stop-options";
import { MapPanel } from "@/components/maps/map-panel";
import { PageHeading } from "@/components/layout/page-heading";
import { FavoriteButton } from "@/features/favorites/favorite-button";
import { StopBoard } from "@/features/stops/stop-board";
import { lineDirection } from "./directions";

export function PublishedLineDetailView({ network, lineId, saved, routeShapes, mapPositions, hours, note, initial }: {
  network: Network; lineId: string; saved: boolean; routeShapes: Record<string, Journey>; mapPositions: StopMapPosition[]; hours: string; note: string; initial: ServiceSnapshot;
}) {
  const line = network.lines.find((line) => line.id === lineId)!;
  const [direction, setDirection] = useState("all");
  const [pointId, setPointId] = useState("");
  const [focusRevision, setFocusRevision] = useState(0);
  const routes = network.routes;
  const shown = routes.filter((route) => direction === "all" || route.id === direction);
  const selectedPoint = mapPositions.find((point) => point.id === pointId && shown.some((route) => route.id === point.routeId));
  const selectedStop = network.stops.find((stop) => stop.id === selectedPoint?.stopId);
  const journey = useMemo((): Journey | null => {
    const legs = network.routes.filter((route) => direction === "all" || route.id === direction).flatMap((route) => (routeShapes[route.id]?.legs ?? []).map((leg) => ({ ...leg, displayColor: lineDirection(route).color, displayLabel: `${lineDirection(route).label} → ${route.name.split("→").at(-1)?.trim()}` })));
    legs.sort((a, b) => Number(b.displayColor === "#2563eb") - Number(a.displayColor === "#2563eb"));
    return legs.length ? { legs, arrival: 0, durationSeconds: 0, transfers: 0 } : null;
  }, [network.routes, routeShapes, direction]);
  const mapNetwork: Network = { ...network, stops: selectedPoint ? [{ id: selectedPoint.stopId, name: `${selectedStop ? stopDisplayName(selectedStop) : "Paradero"} · ${network.routes.find((route) => route.id === selectedPoint.routeId)?.name ?? "Recorrido"}`, latitude: selectedPoint.latitude, longitude: selectedPoint.longitude, mapSourceUrl: selectedPoint.sourceUrl }] : [] };
  function changeDirection(id: string) { setDirection(id); setPointId(""); }
  return <main>
    <PageHeading eyebrow={line.code} title={line.name} description="Consulta el mapa y las paradas de ambos sentidos: bajada en azul y subida en rojo. Identifica el sentido por su destino publicado y confirma el embarque." icon="lines">
      <FavoriteButton kind="line" targetId={lineId} saved={saved} />
    </PageHeading>
    <a className="map-jump" href="#line-map">Ver mapa de la línea ↓</a>
    <div className="workspace">
      <section className="panel">
        <h2>Mapa de la línea {line.code}</h2>
        <p className="font-semibold mt-3">{hours}</p><p className="muted text-sm mt-2">{note}</p>
        <label htmlFor="line-map-direction" className="block mt-5">Sentido del recorrido</label>
        <select id="line-map-direction" value={direction} onChange={(event) => changeDirection(event.target.value)}>
          <option value="all">Ambos sentidos</option>{routes.map((route) => <option key={route.id} value={route.id}>{lineDirection(route).label} → {route.name.split("→").at(-1)?.trim()}</option>)}
        </select>
        <div className="flex gap-4 flex-wrap mt-4"><span style={{ color: "#2563eb" }}>● Bajada · azul</span><span style={{ color: "#dc2626" }}>● Subida · rojo</span></div>
        <h2 className="mt-6">Paradas por sentido</h2>
        {shown.map((route) => {
          const visual = lineDirection(route);
          const stops = network.routeStops.filter((stop) => stop.route_id === route.id).sort((a, b) => a.sequence - b.sequence);
          const source = routeShapes[route.id]?.legs[0]?.roadGeometry;
          return <details key={route.id} open className="mt-4">
            <summary className="font-semibold" style={{ color: visual.color }}>{visual.label} → {route.name.split("→").at(-1)?.trim()} · {stops.length} paradas</summary>
            <p className="muted text-sm mt-3">Duración publicada: {Math.round((stops.at(-1)?.elapsed_seconds ?? 0) / 60)} min. Selecciona una parada para ubicarla en el mapa.</p>
            {stops.length > 1 && <Link className="underline block mt-3" href={`/?origin=${stops[0].stop_id}&destination=${stops.at(-1)!.stop_id}`}>Planificar entre cabeceras de este sentido</Link>}
            <ol className="space-y-2 mt-3 max-h-96 overflow-y-auto" aria-label={`Paradas de ${visual.label.toLowerCase()}`}>{stops.map((stop, index) => {
              const position = mapPositions.find((point) => point.routeId === route.id && point.sequence === stop.sequence);
              const point = network.stops.find((point) => point.id === stop.stop_id)!;
              return <li key={`${route.id}:${stop.sequence}`}><button className={`stop-choice ${selectedPoint?.id === position?.id ? "selected" : ""}`} aria-pressed={Boolean(position && selectedPoint?.id === position.id)} disabled={!position} onClick={() => { setPointId(position!.id); setFocusRevision((value) => value + 1); }}>{index + 1}. {stopDisplayName(point)}</button></li>;
            })}</ol>
            <p className="mt-3 text-sm"><a className="underline" href={route.sourceUrl} target="_blank" rel="noreferrer">Ver paradas y horarios publicados</a>{source?.sourceUrl && <> · <a className="underline" href={source.sourceUrl} target="_blank" rel="noreferrer">Fuente del trazado</a></>}</p>
          </details>;
        })}
      </section>
      <MapPanel id="line-map" network={mapNetwork} journey={journey} selectedStopId={selectedPoint?.stopId} focusRevision={focusRevision} showJourneyEndpoints={false} showStops={Boolean(selectedPoint)}
        mapBadge={`${shown.length} ${shown.length === 1 ? "sentido" : "sentidos"}`}
        mapHint="Azul: bajada. Rojo: subida. Trazados y puntos de embarque referenciales; confirma el destino y el recorrido actual con el operador." />
    </div>
    {selectedPoint && selectedStop && <section className="panel mt-6" aria-label="Parada de la línea"><h2>{stopDisplayName(selectedStop)}</h2><p className="muted mt-3">Ubicación referencial · {selectedPoint.latitude.toFixed(5)}, {selectedPoint.longitude.toFixed(5)}</p><StopBoard network={network} stopId={selectedPoint.stopId} routeId={selectedPoint.routeId} arrivals={initial.arrivals} now={new Date(initial.updatedAt)} /></section>}
  </main>;
}
