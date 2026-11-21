"use client";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import { useEffect } from "react";
import { latLngBounds, type LatLngTuple } from "leaflet";
import { placeReference } from "@/lib/place-reference";
import type { Network } from "@/domain/entities/network";
import type { Journey } from "@/domain/routing/planner";
import "leaflet/dist/leaflet.css";
function Viewport({
  network,
  journey,
}: {
  network: Network;
  journey: Journey | null;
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
    const observer = new ResizeObserver(update);
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map, network, journey]);
  return null;
}
export default function NetworkMap({
  network,
  journey,
  onSelectStop,
  selectedStopId,
}: {
  network: Network;
  journey: Journey | null;
  onSelectStop?: (id: string) => void;
  selectedStopId?: string;
}) {
  return (
    <MapContainer center={[-13.526, -71.965]} zoom={13} scrollWheelZoom={false}>
      <Viewport network={network} journey={journey} />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Trazados: <a href="https://routing.openstreetmap.de/about.html">OSRM / FOSSGIS</a> · <a href="https://www.openstreetmap.org/fixthemap">Corregir mapa</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {journey?.legs
        .filter((leg) => leg.roadGeometry)
        .map((leg, i) => (
          <Polyline
            key={i}
            positions={leg.roadGeometry!.coordinates.map((segment) =>
              segment.map(([lon, lat]) => [lat, lon] as LatLngTuple),
            )}
            pathOptions={{
              color:
                network.lines.find(
                  (l) =>
                    l.id ===
                    network.routes.find((r) => r.id === leg.routeId)?.line_id,
                )?.color ?? "#0f766e",
              weight: 5,
              opacity: 0.9,
            }}
          >
            <Popup>
              Trazado calculado sobre calles de OpenStreetMap. No es un
              recorrido de operador verificado.
            </Popup>
          </Polyline>
        ))}
      {network.stops.map((s) => (
        <CircleMarker
          key={s.id}
          center={[s.latitude, s.longitude]}
          radius={7}
          eventHandlers={{ click: () => onSelectStop?.(s.id) }}
          pathOptions={{
            color: "#0f766e",
            fillColor: selectedStopId === s.id ? "#0f766e" : "white",
            fillOpacity: 1,
            weight: 3,
          }}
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
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
