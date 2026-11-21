"use client";
import dynamic from "next/dynamic";
import type { Network } from "@/domain/entities/network";
import type { Journey } from "@/domain/routing/planner";
import { MapPin, Layers3 } from "lucide-react";
const NetworkMap = dynamic(() => import("./network-map"), {
  ssr: false,
  loading: () => <div className="map-placeholder">Cargando mapa…</div>,
});
export function MapPanel({
  network,
  journey = null,
  onSelectStop,
  selectedStopId,
  showStops = true,
  simulating = false,
  focusRevision,
}: {
  network: Network;
  journey?: Journey | null;
  onSelectStop?: (id: string) => void;
  selectedStopId?: string;
  showStops?: boolean;
  simulating?: boolean;
  focusRevision?: number;
}) {
  return (
    <section className="map-shell map-frame" aria-label="Mapa de transporte">
      <div className="map-heading">
        <span className="map-heading-title">
          <MapPin size={15} />
          Explora Cusco
        </span>
        <small>{network.stops.length} puntos registrados</small>
      </div>
      <div className="map-canvas">
        <NetworkMap
          network={network}
          journey={journey}
          onSelectStop={onSelectStop}
          selectedStopId={selectedStopId}
          showStops={showStops}
          simulating={simulating}
          focusRevision={focusRevision}
        />
      </div>
      <div className="map-legend">
        {journey && (
          <span>
            <i style={{ background: "#0f766e" }} />
            Recorrido seleccionado
          </span>
        )}
        {network.lines
          .filter(() => !journey)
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
