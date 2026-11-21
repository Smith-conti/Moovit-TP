"use client";
import { useMemo, useState } from "react";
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
function localNow() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(new Date())
    .replace(" ", "T");
}
const clock = (seconds: number) =>
  `${String(Math.floor(seconds / 3600)).padStart(2, "0")}:${String(Math.floor((seconds % 3600) / 60)).padStart(2, "0")}`;
export function PlannerView({
  network,
  error,
  favoriteStopIds = [],
  service,
  serviceError,
}: {
  network: Network | null;
  error?: string;
  favoriteStopIds?: string[];
  service?: ServiceSnapshot;
  serviceError?: string;
}) {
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
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setSimulating(false);
    setMessage("");
    setJourneys([]);
    setSelected(0);
    setSort("arrival");
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(data)),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setJourneys(result.journeys ?? (result.journey ? [result.journey] : []));
      setDeparture(timeSeconds(String(data.get("departure")).slice(11)));
      if (!result.journey)
        setMessage(
          "No hay un viaje disponible para esa fecha y hora. Solo se buscan servicios del mismo día.",
        );
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "No se pudo buscar el viaje.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="planner-page">
      <div className="planner-hero">
        <div>
          <p className="eyebrow">MUÉVETE POR CUSCO</p>
          <h1>
            Tu próximo viaje,
            <br />
            <span>más sencillo.</span>
          </h1>
          <p className="muted">
            Encuentra cómo llegar, conoce tus paradas y conecta con la ciudad.
          </p>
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
            <strong>{network?.stops.length ?? "—"}</strong>
            <small>Puntos de interés</small>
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
                <select id="origin" name="origin" required defaultValue="">
                  <option value="" disabled>
                    Elige un lugar de salida
                  </option>
                  {favoriteStopIds.length > 0 && (
                    <optgroup label="Tus paradas favoritas">
                      {network.stops
                        .filter((s) => favoriteStopIds.includes(s.id))
                        .map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                    </optgroup>
                  )}
                  {network.stops
                    .filter((s) => !favoriteStopIds.includes(s.id))
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                </select>
              </div>
              <div className="field place-field">
                <label htmlFor="destination">Destino</label>
                <span className="place-dot destination" aria-hidden="true" />
                <select
                  id="destination"
                  name="destination"
                  required
                  defaultValue=""
                >
                  <option value="" disabled>
                    ¿A dónde quieres ir?
                  </option>
                  {network.stops.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="departure">Fecha y hora de salida · Lima</label>
                <input
                  id="departure"
                  name="departure"
                  type="datetime-local"
                  required
                  defaultValue={localNow()}
                />
              </div>
              <Button className="w-full planner-submit" disabled={busy}>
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
            Duración con horarios simulados. Consulta las próximas llegadas y su
            fuente en Paradas o Líneas.
          </p>
          <div aria-live="polite">
            {message && <p className="error">{message}</p>}
            {journey && network && (
              <section className="results">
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
                      {network.stops.find((s) => s.id === leg.from)?.name}
                    </p>
                    {leg.roadGeometry ? (
                      <p className="muted text-sm mt-2">
                        {(leg.roadGeometry.distanceMeters / 1000).toFixed(1)} km
                        por calles ·{" "}
                        {leg.roadGeometry.roadNames.slice(0, 4).join(", ")}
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
                      {network.stops.find((s) => s.id === leg.to)?.name}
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
                />
              </section>
            )}
          </div>
        </section>
        {network ? (
          <MapPanel
            network={network}
            journey={journey}
            showStops={false}
            simulating={simulating}
          />
        ) : (
          <section
            className="map-shell"
            aria-label="Mapa de lugares de Cusco e itinerario por calles"
          >
            <div className="map-placeholder">
              <MapPinned size={54} strokeWidth={1.3} />
              <h2 className="mt-5">La ciudad empieza aquí</h2>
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
        Lugares reales de Cusco. El trazado sigue calles de OpenStreetMap con
        perfil vehicular; no representa una ruta autorizada de transporte
        público. Los horarios son simulados y el acceso vial puede estar cerca
        del punto señalado.
      </p>
    </main>
  );
}
