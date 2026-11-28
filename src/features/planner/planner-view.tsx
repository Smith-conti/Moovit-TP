"use client";
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  MapPinned,
  Route as RouteIcon,
  Clock3,
  MapPin,
  Search,
  Heart,
} from "lucide-react";
import { MapPanel } from "@/components/maps/map-panel";
import type { Network } from "@/domain/entities/network";
import type { Journey } from "@/domain/routing/planner";
import { Button } from "@/components/ui/button";
import { timeSeconds } from "@/domain/routing/planner";
import { journeySteps } from "@/domain/services/journey-guide";
import type { ServiceSnapshot } from "@/domain/services/transit";
import { JourneyGuide } from "./journey-guide";
import { AlertCenter } from "@/features/service/alert-center";
import { stopDisplayName, stopOptions } from "@/domain/services/stop-options";
import { connectedStopOptions, connectionIndex } from "@/domain/services/stop-connections";
const clock = (seconds: number) =>
  `${String(Math.floor(seconds / 3600)).padStart(2, "0")}:${String(Math.floor((seconds % 3600) / 60)).padStart(2, "0")}`;
export function PlannerView({
  network,
  error,
  favoriteStopIds = [],
  service,
  serviceError,
  initialOrigin = "",
  initialDestination = "",
  initialDeparture = "",
}: {
  network: Network | null;
  error?: string;
  favoriteStopIds?: string[];
  service?: ServiceSnapshot;
  serviceError?: string;
  initialOrigin?: string;
  initialDestination?: string;
  initialDeparture?: string;
}) {
  const options = useMemo(() => network ? stopOptions(network) : [], [network]);
  const connections = useMemo(() => network ? connectionIndex(network) : [], [network]);
  const [origin, setOrigin] = useState(() => options.find((option) => option.stopIds.includes(initialOrigin))?.id ?? "");
  const [destination, setDestination] = useState(() => {
    const selected = options.find((option) => option.stopIds.includes(initialDestination))?.id ?? "";
    return origin && !connectedStopOptions(connections, options, origin).has(selected) ? "" : selected;
  });
  const originConnections = useMemo(() => destination ? connectedStopOptions(connections, options, destination, true) : null, [connections, options, destination]);
  const destinationConnections = useMemo(() => origin ? connectedStopOptions(connections, options, origin) : null, [connections, options, origin]);
  const [selectionNotice, setSelectionNotice] = useState("");
  const searchVersion = useRef(0);
  const [journeys, setJourneys] = useState<Journey[]>([]),
    [selected, setSelected] = useState(0),
    [sort, setSort] = useState("arrival"),
    [departure, setDeparture] = useState(0),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const alternatives = useMemo(
    () =>
      [...journeys].sort((a, b) =>
        sort === "transfers"
          ? a.transfers - b.transfers || a.arrival - b.arrival
          : a.arrival - b.arrival || a.transfers - b.transfers,
      ),
    [journeys, sort],
  );
  const journey = alternatives[selected] ?? null;
  const [simulating, setSimulating] = useState(false);
  const [simulationCompletion, setSimulationCompletion] = useState(0);
  function clearResults() {
    searchVersion.current++;
    setJourneys([]);
    setMessage("");
    setSimulating(false);
    setBusy(false);
    setSelected(0);
  }
  function stopName(id: string) {
    const stop = network?.stops.find((stop) => stop.id === id);
    return stop ? stopDisplayName(stop) : "Paradero";
  }
  function selectOrigin(id: string) {
    clearResults();
    setOrigin(id);
    const incompatible = id && destination && !connectedStopOptions(connections, options, id).has(destination);
    if (incompatible) setDestination("");
    setSelectionNotice(incompatible ? "Se limpió el destino porque no tiene conexión desde el nuevo origen." : "");
  }
  function selectDestination(id: string) {
    clearResults();
    setDestination(id);
    const incompatible = id && origin && !connectedStopOptions(connections, options, id, true).has(origin);
    if (incompatible) setOrigin("");
    setSelectionNotice(incompatible ? "Se limpió el origen porque no tiene conexión hacia el nuevo destino." : "");
  }
  function renderStopChoices(costs: Map<string, number> | null) {
    const render = (items: typeof options) => items.map((option) => <option key={option.id} value={option.id}>{option.name}</option>);
    if (costs) {
      const direct = options.filter((option) => costs.get(option.id) === 1);
      const transfers = options.filter((option) => (costs.get(option.id) ?? 0) > 1);
      return <>
        {direct.length > 0 && <optgroup label="Viaje directo">{render(direct)}</optgroup>}
        {transfers.length > 0 && <optgroup label="Con transbordo">{render(transfers)}</optgroup>}
        {costs.size === 0 && <option disabled>No hay paraderos conectados</option>}
      </>;
    }
    const favorite = options.filter((option) => option.stopIds.some((id) => favoriteStopIds.includes(id)));
    return <>
      {favorite.length > 0 && <optgroup label="Tus paradas favoritas">{render(favorite)}</optgroup>}
      {render(options.filter((option) => !favorite.includes(option)))}
    </>;
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setSimulating(false);
    setMessage("");
    setJourneys([]);
    setSelected(0);
    setSort("arrival");
    const data = new FormData(event.currentTarget);
    const requestId = ++searchVersion.current;
    try {
      const response = await fetch("/api/planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(data), groupStops: true }),
      });
      const result = await response.json();
      if (requestId !== searchVersion.current) return;
      if (!response.ok) throw new Error(result.error);
      setJourneys(result.journeys ?? (result.journey ? [result.journey] : []));
      setDeparture(timeSeconds(String(data.get("departure")).slice(11)));
      if (!result.journey)
        setMessage(
          destinationConnections?.has(destination)
            ? "Hay conexión entre estos paraderos, pero no hay servicio disponible para la fecha y hora elegidas. Prueba otro horario."
            : "No hay una conexión disponible entre estos paraderos.",
        );
    } catch (e) {
      if (requestId !== searchVersion.current) return;
      setMessage(
        e instanceof Error ? e.message : "No se pudo buscar el viaje.",
      );
    } finally {
      if (requestId === searchVersion.current) setBusy(false);
    }
  }
  return (
    <main className="planner-page">
      <div className="planner-hero">
        <div>
          <h1>Buscar rutas</h1>
        </div>
        <aside className="network-overview" aria-label="Resumen de la red">
          <span>
            <MapPin size={15} />
            Cusco, Perú
          </span>
          <div className="network-stat">
            <strong>{network?.lines.length ?? "—"}</strong>
            <small>Conexiones</small>
          </div>
          <div className="network-stat">
            <strong>{network ? options.length : "—"}</strong>
            <small>Paraderos</small>
          </div>
        </aside>
      </div>
      <div className="workspace">
        <section className="panel planner-panel">
          <div className="panel-heading">
            <span>
              <RouteIcon size={19} />
            </span>
            <div>
              <h2>Planifica tu viaje</h2>
              <small>Elige tu próximo destino</small>
            </div>
          </div>
          {network ? (
            <form onSubmit={submit}>
              <div className="field place-field">
                <label htmlFor="origin">Origen</label>
                <span className="place-dot" aria-hidden="true" />
                <select id="origin" name="origin" required value={origin} onChange={(event) => selectOrigin(event.target.value)} aria-describedby="origin-connections">
                  <option value="">
                    Elige tu paradero de salida
                  </option>
                  {renderStopChoices(originConnections)}
                </select>
                <p id="origin-connections" className="muted text-sm mt-2">{originConnections ? originConnections.size ? `${originConnections.size} paraderos desde los que puedes llegar al destino.` : "No hay orígenes conectados hacia este destino. Elige otro destino o limpia la selección." : "Puedes empezar eligiendo el origen o el destino."}</p>
              </div>
              <div className="field place-field">
                <label htmlFor="destination">Destino</label>
                <span className="place-dot destination" aria-hidden="true" />
                <select
                  id="destination"
                  name="destination"
                  required
                  value={destination}
                  onChange={(event) => selectDestination(event.target.value)}
                  aria-describedby="destination-connections"
                >
                  <option value="">
                    Elige tu paradero de llegada
                  </option>
                  {renderStopChoices(destinationConnections)}
                </select>
                <p id="destination-connections" className="muted text-sm mt-2">{destinationConnections ? destinationConnections.size ? `${destinationConnections.size} destinos conectados con tu origen.` : "No hay destinos conectados desde este origen. Elige otro origen o limpia la selección." : "Elige un origen para filtrar los destinos conectados."}</p>
              </div>
              {(origin || destination) && <Button type="button" variant="outline" className="mb-4" onClick={() => { setOrigin(""); setDestination(""); setSelectionNotice(""); clearResults(); }}>Limpiar selección</Button>}
              {selectionNotice && <p role="status" className="notice mb-4">{selectionNotice}</p>}
              <div className="field">
                <label htmlFor="departure">Fecha y hora de salida · Lima</label>
                <input
                  id="departure"
                  name="departure"
                  type="datetime-local"
                  required
                  defaultValue={initialDeparture}
                  onChange={clearResults}
                />
              </div>
              <p className="muted text-sm mb-4">Se muestran conexiones directas o con hasta dos transbordos, respetando el sentido del recorrido. Al buscar se comprueba la disponibilidad para la hora elegida.</p>
              <Button className="w-full planner-submit" disabled={busy || !origin || !destination || origin === destination}>
                <Search size={17} aria-hidden="true" />
                {busy ? "Buscando…" : "Buscar viaje"}
              </Button>
              <Link className="quick-link" href="/favoritos">
                <Heart size={13} />
                Acceder a mis favoritos
              </Link>
            </form>
          ) : (
            <div className="notice">
              {error ?? "Configura Supabase para consultar la red."}
              <br />
              Copia <code>.env.example</code> a <code>.env.local</code>, añade
              las dos variables públicas y ejecuta la migración y el seed.
              Consulta el README.
            </div>
          )}
          <p className="form-note mt-5 flex gap-2">
            <Clock3 size={18} className="shrink-0" />
            {network?.provenance ? "Duraciones y esperas estimadas. Confirma el punto de embarque y el horario del servicio." : "Duración con horarios simulados. Consulta las próximas llegadas y su fuente en Paradas o Líneas."}
          </p>
          <div aria-live="polite">
            {message && <p className="error">{message}</p>}
            {journey && network && (
              <section className="results">
                <h2 className="mt-4 mb-3">Líneas y rutas para tu trayecto</h2><a className="map-jump" href="#planner-map">Ver este trayecto en el mapa ↓</a>
                <label htmlFor="journey-sort">Comparar alternativas</label>
                <select
                  id="journey-sort"
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value);
                    setSelected(0);
                  }}
                >
                  <option value="arrival">Menor hora de llegada</option>
                  <option value="transfers">Menos transbordos</option>
                </select>
                <fieldset className="my-5">
                  <legend className="font-semibold mb-3">
                    Alternativas de viaje ({alternatives.length})
                  </legend>
                  <div className="space-y-2">
                    {alternatives.map((option, i) => (
                      <button
                        key={i}
                        type="button"
                        className={`stop-choice option-card ${selected === i ? "selected" : ""}`}
                        aria-pressed={selected === i}
                        onClick={() => setSelected(i)}
                      >
                        <strong>
                          Opción {i + 1} ·{" "}
                          {Math.ceil(option.durationSeconds / 60)} min
                        </strong>
                        <span className="block text-sm">
                          Salida {clock(option.legs[0].departure)} · Llegada{" "}
                          {clock(option.arrival)} · {option.transfers}{" "}
                          {option.transfers === 1
                            ? "transbordo"
                            : "transbordos"}
                        </span>
                        <span className="block text-sm muted">
                          {option.legs
                            .map(
                              (l) =>
                                network.routes.find((r) => r.id === l.routeId)
                                  ?.name,
                            )
                            .join(" · ")}
                        </span>
                      </button>
                    ))}
                  </div>
                </fieldset>
                <div className="journey-summary">
                  <h2>
                    {Math.ceil(journey.durationSeconds / 60)} min ·{" "}
                    {journey.transfers}{" "}
                    {journey.transfers === 1 ? "transbordo" : "transbordos"}
                  </h2>
                  <p className="muted">
                    Llegada estimada: {clock(journey.arrival)} · Incluye espera
                  </p>
                </div>
                {journey.legs.map((leg, i) => (
                  <div className="leg" key={i}>
                    <strong>
                      {network.routes.find((r) => r.id === leg.routeId)?.name}
                    </strong>
                    <p>
                      {clock(leg.departure)} ·{" "}
                      {stopName(leg.from)}
                    </p>
                    {leg.roadGeometry ? (
                      <p className="muted text-sm mt-2">
                        {(leg.roadGeometry.distanceMeters / 1000).toFixed(1)} km
                        {leg.roadGeometry.approximate ? " en trazado referencial" : " por calles"} ·{" "}
                        {leg.roadGeometry.approximate ? <a className="underline" href={leg.roadGeometry.sourceUrl} target="_blank" rel="noreferrer">Ver fuente del mapa</a> : leg.roadGeometry.roadNames.slice(0, 4).join(", ")}
                      </p>
                    ) : (
                      <p className="notice mt-3">
                        No hay trazado vial disponible para este recorrido. El
                        itinerario sigue disponible; no se dibujarán líneas
                        rectas.
                      </p>
                    )}
                    <p>
                      {clock(leg.arrival)} ·{" "}
                      {stopName(leg.to)}
                    </p>
                  </div>
                ))}
                <details className="mt-5">
                  <summary className="font-semibold cursor-pointer">
                    Indicaciones paso a paso
                  </summary>
                  <ol className="list-decimal pl-5 mt-4 space-y-3 text-sm">
                    {journeySteps(network, journey, departure).map(
                      (step, i) => (
                        <li key={i}>{step.label}</li>
                      ),
                    )}
                  </ol>
                </details>
                <JourneyGuide
                  key={journey.legs
                    .map((l) => `${l.scheduleId}:${l.from}:${l.to}`)
                    .join("|")}
                  network={network}
                  journey={journey}
                  onSimulationChange={setSimulating}
                  simulationCompletion={simulationCompletion}
                />
              </section>
            )}
          </div>
        </section>
        {network ? (
          <MapPanel id="planner-map"
            network={network}
            journey={journey}
            showStops={false}
            showLineLegend={false}
            simulating={simulating}
            onSimulationComplete={() => setSimulationCompletion((value) => value + 1)}
          />
        ) : (
          <section
            className="map-shell"
            aria-label="Mapa de lugares de Cusco e itinerario por calles"
          >
            <div className="map-placeholder">
              <MapPinned size={54} strokeWidth={1.3} />
              <h2 className="mt-5">Mapa de rutas</h2>
              <p className="muted max-w-sm">
                El mapa mostrará los lugares de Cusco cuando conectes la base de
                datos.
              </p>
            </div>
          </section>
        )}
      </div>
      {network && service && (
        <AlertCenter
          network={network}
          initial={service}
          initialError={serviceError}
          lineIds={
            journey
              ? journey.legs.flatMap((l) => {
                  const route = network.routes.find((r) => r.id === l.routeId);
                  return route ? [route.line_id] : [];
                })
              : network.lines.map((l) => l.id)
          }
          stopIds={
            journey
              ? journey.legs.flatMap((l) => l.stopIds)
              : network.stops.map((s) => s.id)
          }
        />
      )}
      <p className="muted journey-disclaimer mt-4">
        {network?.provenance ? "Recorridos publicados de diez líneas de Cusco. Las horas de llegada son estimaciones, no un horario del operador. El mapa combina trazados colaborativos de WikiRoutes y secuencias de Moovit mediante correspondencia de nombres y orden. El tramo y los puntos de subida y bajada son referenciales; confirma el recorrido actual y el embarque. No representa la posición de un bus en vivo." : <>Lugares reales de Cusco. El trazado sigue calles de OpenStreetMap con
        perfil vehicular; no representa una ruta autorizada de transporte
        público. Los horarios son simulados y el acceso vial puede estar cerca
        del punto señalado.</>}
      </p>
    </main>
  );
}
