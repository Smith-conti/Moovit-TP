"use client";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { Marker, Tooltip, useMap } from "react-leaflet";
import { divIcon, type Marker as LeafletMarker } from "leaflet";
import type { Journey } from "@/domain/routing/planner";
import {
  simulationTrack,
  simulationPosition,
} from "@/features/planner/simulation-track";
const vehicleIcon = divIcon({
  className: "simulation-vehicle",
  html: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40"><circle cx="20" cy="20" r="19" fill="#123f34" stroke="#d8f280" stroke-width="2"/><path d="M13 12h14v15H13z" fill="#d8f280"/><path d="M15 14h10v7H15z" fill="#123f34"/><circle cx="16" cy="25" r="1.5" fill="#123f34"/><circle cx="24" cy="25" r="1.5" fill="#123f34"/><path d="M15 27v3m10-3v3" stroke="#d8f280" stroke-width="3"/></svg>',
  iconSize: [40, 40],
  iconAnchor: [20, 20],
  tooltipAnchor: [0, -24],
});
export default function VehicleSimulation({ journey, onComplete }: { journey: Journey; onComplete?: () => void }) {
  const completed = useRef(false);
  const announceCompletion = useEffectEvent(() => onComplete?.());
  const map = useMap();
  const track = useMemo(() => simulationTrack(journey), [journey]);
  const marker = useRef<LeafletMarker | null>(null);
  const elapsed = useRef(0);
  const [paused, setPaused] = useState(false),
    [percent, setPercent] = useState(0),
    [restart, setRestart] = useState(0);
  const start = useMemo(() => simulationPosition(track, 0), [track]);
  useEffect(() => {
    map.getContainer().scrollIntoView({ block: "center", behavior: "instant" });
  }, [map]);
  useEffect(() => {
    if (paused || !track.length) return;
    let frame = 0,
      previous: number | null = null,
      lastDisplay = 0;
    function tick(time: number) {
      if (previous !== null)
        elapsed.current = Math.min(45000, elapsed.current + time - previous);
      previous = time;
      const progress = elapsed.current / 45000;
      const position = simulationPosition(track, progress);
      if (position) {
        marker.current?.setLatLng(position);
        if (!map.getBounds().pad(-0.15).contains(position))
          map.panTo(position, { animate: false });
      }
      if (time - lastDisplay > 150 || progress === 1) {
        setPercent(Math.floor(progress * 100));
        lastDisplay = time;
      }
      if (progress < 1) frame = requestAnimationFrame(tick);
      else if (!completed.current) {
        completed.current = true;
        announceCompletion();
      }
    }
    frame = requestAnimationFrame(tick);
    const visibility = () => {
      previous = null;
    };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [map, track, paused, restart]);
  if (!start)
    return (
      <div className="simulation-controls" role="status">
        No hay trazado vial disponible para animar este viaje.
      </div>
    );
  return (
    <>
      <Marker
        position={start}
        icon={vehicleIcon}
        ref={marker}
        zIndexOffset={1000}
        title="Vehículo simulado"
        alt="Vehículo simulado"
      >
        <Tooltip permanent direction="top">
          Vehículo simulado
        </Tooltip>
      </Marker>
      <div
        className="simulation-controls"
        onMouseDown={(event) => event.stopPropagation()}
        onTouchStart={(event) => event.stopPropagation()}
        onPointerDown={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
      >
        <div role="status">
          <strong>
            {percent === 100
              ? "Llegaste al destino"
              : paused
                ? "Simulación en pausa"
                : "Simulando recorrido"}
          </strong>
          <span>{percent}% · Animación de 45 s · Sin GPS</span>
        </div>
        <progress
          aria-label="Progreso del recorrido simulado"
          value={percent}
          max={100}
        />
        <div className="simulation-actions">
          <button
            type="button"
            disabled={percent === 100}
            onClick={() => setPaused(!paused)}
          >
            {paused ? "Continuar recorrido" : "Pausar recorrido"}
          </button>
          <button
            type="button"
            onClick={() => {
              elapsed.current = 0;
              completed.current = false;
              setPercent(0);
              setPaused(false);
              setRestart((value) => value + 1);
              marker.current?.setLatLng(start);
              map.panTo(start, { animate: false });
            }}
          >
            Reiniciar recorrido
          </button>
        </div>
      </div>
    </>
  );
}
