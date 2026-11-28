"use client";
import dynamic from "next/dynamic";
import type { Network } from "@/domain/entities/network";
import { hasCoordinates } from "@/domain/entities/network";
import type { Journey } from "@/domain/routing/planner";
import { MapPin, Layers3 } from "lucide-react";
import { Component, useEffect, useState, type ReactNode } from "react";
function MapLoading() {
  const [slow, setSlow] = useState(false);
  useEffect(() => { const timer = setTimeout(() => setSlow(true), 12000); return () => clearTimeout(timer); }, []);
  return <div className="map-placeholder" role="status"><p>{slow ? "El mapa está tardando en iniciar. Comprueba tu conexión e inténtalo de nuevo." : "Cargando mapa…"}</p>{slow && <button type="button" className="underline mt-3" onClick={() => window.location.reload()}>Recargar página</button>}</div>;
}
class MapErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? <div className="map-placeholder" role="alert"><p>No se pudo iniciar el mapa.</p><button type="button" className="underline mt-3" onClick={() => window.location.reload()}>Recargar página</button></div> : this.props.children;
  }
}
const NetworkMap = dynamic(() => import("./network-map"), {
  ssr: false,
  loading: MapLoading,
});
export function MapPanel({
  network,
  journey = null,
  onSelectStop,
  selectedStopId,
  showStops = true,
  simulating = false,
  onSimulationComplete,
  focusRevision,
  showLineLegend = true,
  mapHint,
  showJourneyEndpoints = true,
  mapBadge,
  id,
}: {
  network: Network;
  journey?: Journey | null;
  onSelectStop?: (id: string) => void;
  selectedStopId?: string;
  showStops?: boolean;
  simulating?: boolean;
  onSimulationComplete?: () => void;
  focusRevision?: number;
  showLineLegend?: boolean;
  mapHint?: string;
  showJourneyEndpoints?: boolean;
  mapBadge?: string;
  id?: string;
}) {
  const mappedStopCount = network.stops.filter(hasCoordinates).length;
  return (
    <section id={id} className="map-shell map-frame" aria-label="Mapa de transporte">
      <div className="map-heading">
        <span className="map-heading-title">
          <MapPin size={15} />
          Explora Cusco
        </span>
        <small>{mapBadge ?? (journey ? `${journey.legs.length} ${journey.legs.length === 1 ? "tramo del viaje" : "tramos del viaje"}` : showStops ? `${mappedStopCount} ${mappedStopCount === 1 ? "ubicación en el mapa" : "ubicaciones en el mapa"}` : "Elige tu trayecto")}</small>
      </div>
      <div className="map-canvas">
        <MapErrorBoundary>
        <NetworkMap
          network={network}
          journey={journey}
          onSelectStop={onSelectStop}
          selectedStopId={selectedStopId}
          showStops={showStops}
          simulating={simulating}
          onSimulationComplete={onSimulationComplete}
          focusRevision={focusRevision}
          showJourneyEndpoints={showJourneyEndpoints}
        />
        </MapErrorBoundary>
      </div>
      <div className="map-legend">
        {(network.provenance || mapHint) && <p className="map-legend-note">{mapHint ?? (journey ? "A: origen · B: destino · ↔: transbordo. Trazado y embarques referenciales; pueden diferir del servicio actual." : "Elige origen y destino y busca un viaje para dibujar su recorrido.")}</p>}
        {journey?.legs.map((leg, index) => {
          const route = network.routes.find((route) => route.id === leg.routeId);
          const line = network.lines.find((line) => line.id === route?.line_id);
          return leg.roadGeometry && <span key={`${leg.routeId}:${index}`}><i style={{ background: leg.displayColor ?? line?.color ?? "#0f766e" }} />{leg.displayLabel ?? (line ? `${line.code} · ${line.name}` : "Recorrido seleccionado")}</span>;
        })}
        {network.lines
          .filter(() => !journey && showLineLegend)
          .map((l) => (
            <span key={l.id}>
              <i style={{ background: l.color }} />
              {l.code} · {l.name}
            </span>
          ))}
        <span className="map-legend-note">
          <Layers3 size={12} />
          OpenStreetMap
        </span>
      </div>
    </section>
  );
}
