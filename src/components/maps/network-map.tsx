"use client";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import { useEffect, useRef, useState } from "react";
import type { TileLayer as LeafletTileLayer } from "leaflet";
import { divIcon, latLngBounds, type LatLngTuple } from "leaflet";
import { placeReference } from "@/lib/place-reference";
import type { Network } from "@/domain/entities/network";
import type { Journey } from "@/domain/routing/planner";
import "leaflet/dist/leaflet.css";
import VehicleSimulation from "./vehicle-simulation";
function Viewport({
  network,
  journey,
  selectedStopId,
  focusRevision,
}: {
  network: Network;
  journey: Journey | null;
  selectedStopId?: string;
  focusRevision?: number;
}) {
  const map = useMap();
  useEffect(() => {
    const coordinates: LatLngTuple[] = journey
      ? journey.legs.flatMap(
          (leg) =>
            leg.roadGeometry?.coordinates.flatMap((segment) =>
              segment.map(([lon, lat]) => [lat, lon] as LatLngTuple),
            ) ??
            leg.stopIds.flatMap((id) => {
              const stop = network.stops.find((s) => s.id === id);
              return stop
                ? [[stop.latitude, stop.longitude] as LatLngTuple]
                : [];
            }),
        )
      : network.stops.map((s) => [s.latitude, s.longitude]);
    const update = () => {
      map.invalidateSize({ pan: false });
      if (coordinates.length)
        map.fitBounds(latLngBounds(coordinates), {
          padding: [32, 32],
          maxZoom: 16,
          animate: false,
        });
    };
    update();
    const observer = new ResizeObserver(() =>
      map.invalidateSize({ pan: false }),
    );
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map, network, journey]);
  useEffect(() => {
    const stop = network.stops.find((s) => s.id === selectedStopId);
    if (stop)
      map.setView([stop.latitude, stop.longitude], 17, { animate: false });
  }, [map, network, selectedStopId, focusRevision]);
  return null;
}
export default function NetworkMap({
  network,
  journey,
  onSelectStop,
  selectedStopId,
  showStops = true,
  simulating = false,
  focusRevision,
}: {
  network: Network;
  journey: Journey | null;
  onSelectStop?: (id: string) => void;
  selectedStopId?: string;
  showStops?: boolean;
  simulating?: boolean;
  focusRevision?: number;
}) {
  const [tileLoading, setTileLoading] = useState(true),
    [tileError, setTileError] = useState(false);
  const tiles = useRef<LeafletTileLayer | null>(null);
  return (
    <MapContainer
      center={[-13.526, -71.965]}
      zoom={13}
      scrollWheelZoom={true}
      touchZoom={true}
      doubleClickZoom={true}
      fadeAnimation={false}
      zoomAnimation={false}
    >
      <Viewport
        network={network}
        journey={journey}
        selectedStopId={selectedStopId}
        focusRevision={focusRevision}
      />
      <TileLayer
        ref={tiles}
        eventHandlers={{
          loading: () => setTileLoading(true),
          load: () => setTileLoading(false),
          tileerror: () => setTileError(true),
        }}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Trazados: <a href="https://routing.openstreetmap.de/about.html">OSRM / FOSSGIS</a> · <a href="https://www.openstreetmap.org/fixthemap">Corregir mapa</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {(tileLoading || tileError) && (
        <div className="map-tile-notice" role="status">
          {tileError ? (
            <>
              <span>La cartografía no pudo cargarse por completo.</span>
              <button
                type="button"
                onClick={() => {
                  setTileError(false);
                  setTileLoading(true);
                  tiles.current?.redraw();
                }}
              >
                Reintentar mapa
              </button>
            </>
          ) : (
            <span>Cargando cartografía…</span>
          )}
        </div>
      )}
      {journey?.legs.some((leg) => leg.roadGeometry) && (
        <Polyline
          positions={journey.legs.flatMap(
            (leg) =>
              leg.roadGeometry?.coordinates.map((segment) =>
                segment.map(([lon, lat]) => [lat, lon] as LatLngTuple),
              ) ?? [],
          )}
          pathOptions={{ color: "#0f766e", weight: 5, opacity: 0.9 }}
        >
          <Popup>
            Recorrido seleccionado sobre calles de OpenStreetMap. No es un
            recorrido de operador verificado.
          </Popup>
        </Polyline>
      )}
      {simulating && journey && (
        <VehicleSimulation
          key={journey.legs
            .map((leg) => `${leg.scheduleId}:${leg.from}:${leg.to}`)
            .join("|")}
          journey={journey}
        />
      )}
      {showStops &&
        network.stops.map((s) => (
          <Marker
            key={s.id}
            position={[s.latitude, s.longitude]}
            title={s.name}
            alt={s.name}
            icon={divIcon({
              className: `stop-map-pin ${selectedStopId === s.id ? "is-selected" : ""}`,
              html: '<svg xmlns="http://www.w3.org/2000/svg" width="34" height="42" viewBox="0 0 34 42"><path d="M17 40S2 25 2 17a15 15 0 1 1 30 0c0 8-15 23-15 23Z" fill="currentColor" stroke="white" stroke-width="2"/><circle cx="17" cy="17" r="5" fill="white"/></svg>',
              iconSize: [34, 42],
              iconAnchor: [17, 40],
              popupAnchor: [0, -36],
            })}
            eventHandlers={{ click: () => onSelectStop?.(s.id) }}
          >
            <Popup>
              {s.name}
              {onSelectStop && (
                <>
                  <br />
                  <button
                    type="button"
                    className="underline"
                    onClick={() => onSelectStop(s.id)}
                  >
                    Ver líneas y llegadas
                  </button>
                </>
              )}
              <br />
              Punto de referencia; no es un paradero oficial verificado.
              {placeReference(s) && (
                <>
                  <br />
                  <a
                    href={placeReference(s)!.osmUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Ver lugar en OpenStreetMap
                  </a>
                </>
              )}
            </Popup>
          </Marker>
        ))}
    </MapContainer>
  );
}
