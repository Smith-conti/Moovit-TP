"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import type { Network } from "@/domain/entities/network";
import { nearbyStops, type ServiceSnapshot } from "@/domain/services/transit";
import { MapPanel } from "@/components/maps/map-panel";
import { Button } from "@/components/ui/button";
import { FavoriteButton } from "@/features/favorites/favorite-button";
import { placeReference } from "@/lib/place-reference";
import { useServiceFeed } from "@/features/service/use-service-feed";
import { ServiceAlertPanel } from "@/features/service/alert-center";
import { StopBoard } from "./stop-board";
import { PageHeading } from "@/components/layout/page-heading";
import { MapPin, LocateFixed, Search } from "lucide-react";
export function StopsView({
  network,
  savedIds,
  initial,
  initialError,
  initialSearch = "",
}: {
  network: Network;
  savedIds: string[];
  initial: ServiceSnapshot;
  initialError?: string;
  initialSearch?: string;
}) {
  const [query, setQuery] = useState(initialSearch),
    [selectedId, setSelectedId] = useState(
      network.stops.find((s) =>
        s.name
          .toLocaleLowerCase("es")
          .includes(initialSearch.toLocaleLowerCase("es")),
      )?.id ??
        network.stops[0]?.id ??
        "",
    ),
    [point, setPoint] = useState<{
      latitude: number;
      longitude: number;
    } | null>(null),
    [locating, setLocating] = useState(false),
    [geoError, setGeoError] = useState(""),
    [radius, setRadius] = useState(1500);
  const feed = useServiceFeed(initial, initialError);
  const { snapshot, error, now } = feed;
  const selected = network.stops.find((s) => s.id === selectedId);
  const near = useMemo(
    () => (point ? nearbyStops(network.stops, point, radius) : []),
    [network, point, radius],
  );
  const visible = useMemo(
    () =>
      (point ? near : network.stops).filter((s) =>
        s.name.toLocaleLowerCase("es").includes(query.toLocaleLowerCase("es")),
      ),
    [network, point, near, query],
  );
  const mapNetwork = useMemo(
    () => (point && visible.length ? { ...network, stops: visible } : network),
    [network, point, visible],
  );
  const [focusRevision, setFocusRevision] = useState(0);
  function selectStop(id: string) {
    setSelectedId(id);
    setFocusRevision((value) => value + 1);
  }
  function locate() {
    setGeoError("");
    if (!navigator.geolocation) {
      setGeoError(
        "Este navegador no permite consultar ubicación. Puedes buscar por nombre.",
      );
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const location = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        setPoint(location);
        const closest = nearbyStops(network.stops, location, radius)[0];
        if (closest) selectStop(closest.id);
        setLocating(false);
      },
      () => {
        setGeoError(
          "No se pudo obtener tu ubicación. Revisa el permiso o busca una parada por nombre.",
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  }
  return (
    <main>
      <PageHeading
        eyebrow="ENCUENTRA TU CONEXIÓN"
        title="Paradas y lugares de Cusco"
        description="Explora los puntos de la red y consulta las próximas llegadas. Son lugares de referencia, no paraderos oficiales verificados."
        icon="map"
      >
        <span className="metric-pill">
          <MapPin size={18} />
          <strong>{network.stops.length}</strong> puntos de referencia
        </span>
      </PageHeading>
      <div className="workspace stops-workspace">
        <section className="panel">
          <div className="panel-heading">
            <span>
              <MapPin size={19} />
            </span>
            <div>
              <h2>Encuentra tu parada</h2>
              <small>Tu conexión empieza aquí</small>
            </div>
          </div>
          <label htmlFor="stop-search">Buscar parada</label>
          <div className="search-box">
            <Search size={17} aria-hidden="true" />
            <input
              id="stop-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Busca por nombre"
            />
          </div>
          <div className="flex flex-wrap gap-3 mt-4">
            <Button variant="outline" disabled={locating} onClick={locate}>
              <LocateFixed size={15} aria-hidden="true" />
              {locating ? "Consultando…" : "Usar mi ubicación"}
            </Button>
            {point && (
              <Button variant="outline" onClick={() => setPoint(null)}>
                Mostrar todas
              </Button>
            )}
          </div>
          <p className="muted text-sm mt-3">
            La ubicación se solicita al pulsar el botón y se utiliza en este
            dispositivo; no se guarda un historial.
          </p>
          {geoError && (
            <p className="error" role="alert">
              {geoError}
            </p>
          )}
          {point && (
            <div className="mt-4">
              <label htmlFor="near-radius">Radio de búsqueda</label>
              <select
                id="near-radius"
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
              >
                <option value={500}>500 metros</option>
                <option value={1500}>1,5 km</option>
                <option value={3000}>3 km</option>
              </select>
              <p role="status" className="muted text-sm mt-3">
                {near.length} puntos cercanos. Distancias en línea recta, no
                rutas a pie.
              </p>
            </div>
          )}
          <ul className="stop-list mt-5" aria-label="Resultados de paradas">
            {visible.map((stop) => (
              <li key={stop.id}>
                <button
                  className={`stop-choice ${selectedId === stop.id ? "selected" : ""}`}
                  onClick={() => selectStop(stop.id)}
                  aria-pressed={selectedId === stop.id}
                >
                  {stop.name}
                  {"distance" in stop && (
                    <span className="block text-sm muted">
                      {Math.round(Number(stop.distance))} m
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
          {visible.length === 0 && (
            <p className="notice mt-4">
              No hay puntos registrados en esta búsqueda. Amplía el radio o
              busca por nombre.
            </p>
          )}
        </section>
        <MapPanel
          network={mapNetwork}
          onSelectStop={selectStop}
          focusRevision={focusRevision}
          selectedStopId={selectedId}
        />
      </div>
      {selected && (
        <section className="panel mt-6" aria-label="Detalle de parada">
          <div className="flex justify-between items-start gap-4 flex-wrap">
            <div className="stop-detail-title">
              <span className="stop-detail-icon">
                <MapPin size={22} />
              </span>
              <div>
                <h2>{selected.name}</h2>
                <p className="muted">
                  {selected.latitude.toFixed(5)},{" "}
                  {selected.longitude.toFixed(5)}
                </p>
                {placeReference(selected) && (
                  <a
                    href={placeReference(selected)!.osmUrl}
                    className="text-teal-800 underline text-sm"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Fuente: OpenStreetMap
                  </a>
                )}
              </div>
            </div>
            <FavoriteButton
              key={`${selected.id}:${savedIds.includes(selected.id)}`}
              kind="stop"
              targetId={selected.id}
              saved={savedIds.includes(selected.id)}
            />
          </div>
          <p className="mt-4 font-semibold">Líneas que pasan por este punto</p>
          <div className="flex gap-3 flex-wrap mt-3">
            {network.lines
              .filter((l) =>
                network.routes.some(
                  (r) =>
                    r.line_id === l.id &&
                    network.routeStops.some(
                      (s) => s.route_id === r.id && s.stop_id === selected.id,
                    ),
                ),
              )
              .map((l) => (
                <Link
                  key={l.id}
                  href={`/lineas/${l.id}`}
                  className="line-code"
                  style={{ background: l.color }}
                >
                  {l.code} · {l.name}
                </Link>
              ))}
          </div>
          {error && (
            <p className="notice" role="status">
              {error}
            </p>
          )}
          <StopBoard
            network={network}
            stopId={selected.id}
            arrivals={error ? [] : snapshot.arrivals}
            now={now}
          />
        </section>
      )}
      <ServiceAlertPanel
        network={network}
        feed={feed}
        lineIds={network.routes
          .filter((r) =>
            network.routeStops.some(
              (s) => s.route_id === r.id && s.stop_id === selectedId,
            ),
          )
          .map((r) => r.line_id)}
        stopIds={selectedId ? [selectedId] : []}
      />
    </main>
  );
}
