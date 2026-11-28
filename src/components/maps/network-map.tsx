"use client";
import {
  MapContainer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import { Fragment, useEffect } from "react";
import { divIcon, latLngBounds, type LatLngTuple } from "leaflet";
import { placeReference } from "@/lib/place-reference";
import type { Network } from "@/domain/entities/network";
import { hasCoordinates } from "@/domain/entities/network";
import type { Journey } from "@/domain/routing/planner";
import "leaflet/dist/leaflet.css";
import VehicleSimulation from "./vehicle-simulation";
import { stopDisplayName } from "@/domain/services/stop-options";
import { MapTiles } from "./map-tiles";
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
              return stop && hasCoordinates(stop)
                ? [[stop.latitude, stop.longitude] as LatLngTuple]
                : [];
            }),
        )
      : network.stops.filter(hasCoordinates).map((s) => [s.latitude, s.longitude]);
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
    if (stop && hasCoordinates(stop))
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
  onSimulationComplete,
  focusRevision,
  showJourneyEndpoints = true,
}: {
  network: Network;
  journey: Journey | null;
  onSelectStop?: (id: string) => void;
  selectedStopId?: string;
  showStops?: boolean;
  simulating?: boolean;
  onSimulationComplete?: () => void;
  focusRevision?: number;
  showJourneyEndpoints?: boolean;
}) {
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
      <MapTiles />
      {journey?.legs.map((leg, index) => {
        const geometry = leg.roadGeometry;
        if (!geometry) return null;
        const route = network.routes.find((route) => route.id === leg.routeId);
        const line = network.lines.find((line) => line.id === route?.line_id);
        const points = geometry.coordinates.flat();
        if (points.length < 2) return null;
        return <Fragment key={`${leg.routeId}:${index}`}>
          <Polyline positions={geometry.coordinates.map((segment) => segment.map(([lon, lat]) => [lat, lon] as LatLngTuple))}
            pathOptions={{ className: "journey-route", color: leg.displayColor ?? line?.color ?? "#0f766e", weight: leg.displayColor ? leg.displayColor === "#2563eb" ? 8 : 4 : 6, opacity: .9, dashArray: geometry.approximate ? "10 4" : undefined }}>
            <Popup><strong>{leg.displayLabel ?? `${line?.code} · ${line?.name}`}</strong><br />{geometry.approximate ? "Trazado referencial. Confirma los puntos de embarque y el recorrido actual." : "Trazado vial de referencia."}<br />
              {geometry.sourceUrl ? <a href={geometry.sourceUrl} target="_blank" rel="noreferrer">Fuente: {geometry.source}</a> : geometry.source}
            </Popup>
          </Polyline>
          {showJourneyEndpoints && [{ id: leg.from, point: points[0], label: index === 0 ? "Origen" : "Transbordo", symbol: index === 0 ? "A" : "↔" },
            { id: leg.to, point: points.at(-1)!, label: index === journey.legs.length - 1 ? "Destino" : "Bajada para transbordo", symbol: index === journey.legs.length - 1 ? "B" : "↔" }].map((endpoint, position) => {
              const stop = network.stops.find((stop) => stop.id === endpoint.id);
              const title = `${endpoint.label}: ${stop ? stopDisplayName(stop) : "Paradero"}`;
              return <Marker key={`${index}:${position}`} position={[endpoint.point[1], endpoint.point[0]]} title={title} alt={title}
                eventHandlers={{ add: (event) => { (event.target as import("leaflet").Marker).getElement()?.setAttribute("aria-label", title); } }}
                icon={divIcon({ className: "journey-endpoint", html: `<span>${endpoint.symbol}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] })}>
                <Popup><strong>{title}</strong><br />{geometry.approximate ? "Ubicación referencial sobre el trazado publicado; confirma el embarque." : "Punto de referencia del itinerario."}</Popup>
              </Marker>;
          })}
        </Fragment>;
      })}
      {simulating && journey && (
        <VehicleSimulation
          onComplete={onSimulationComplete}
          key={journey.legs
            .map((leg) => `${leg.scheduleId}:${leg.from}:${leg.to}`)
            .join("|")}
          journey={journey}
        />
      )}
      {showStops &&
        network.stops.filter(hasCoordinates).filter((stop) => !journey || journey.legs.some((leg) => leg.stopIds.includes(stop.id))).map((s) => (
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
              {s.mapSourceUrl && <><br /><a href={s.mapSourceUrl} target="_blank" rel="noreferrer">Fuente de la ubicación referencial</a></>}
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
