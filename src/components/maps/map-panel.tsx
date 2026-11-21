"use client";
import dynamic from "next/dynamic";
import type { Network } from "@/domain/entities/network";
import type { Journey } from "@/domain/routing/planner";
const NetworkMap = dynamic(() => import("./network-map"), {
  ssr: false,
  loading: () => <div className="map-placeholder">Cargando mapa…</div>,
});
export function MapPanel({
  network,
  journey = null,
  onSelectStop,
  selectedStopId,
}: {
  network: Network;
  journey?: Journey | null;
  onSelectStop?: (id: string) => void;
  selectedStopId?: string;
}) {
  return (
    <section className="map-shell" aria-label="Mapa de transporte">
      <NetworkMap
        network={network}
        journey={journey}
        onSelectStop={onSelectStop}
        selectedStopId={selectedStopId}
      />
    </section>
  );
}
