"use client";
import { useMemo, useState } from "react";
import type { Network } from "@/domain/entities/network";
import type { Journey } from "@/domain/routing/planner";
import type { ServiceSnapshot } from "@/domain/services/transit";
import { MapPanel } from "@/components/maps/map-panel";
import { FavoriteButton } from "@/features/favorites/favorite-button";
import { StopBoard } from "@/features/stops/stop-board";
import { useServiceFeed } from "@/features/service/use-service-feed";
import { ServiceAlertPanel } from "@/features/service/alert-center";
import { PageHeading } from "@/components/layout/page-heading";
import { BusFront } from "lucide-react";
export function LineDetailView({
  network,
  lineId,
  saved,
  routeShapes,
  initial,
  initialError,
}: {
  network: Network;
  lineId: string;
  saved: boolean;
  routeShapes: Record<string, Journey>;
  initial: ServiceSnapshot;
  initialError?: string;
}) {
  const line = network.lines.find((l) => l.id === lineId)!;
  const routes = network.routes.filter((r) => r.line_id === lineId);
  const [routeId, setRouteId] = useState(routes[0]?.id ?? ""),
    [stopId, setStopId] = useState("");
  const feed = useServiceFeed(initial, initialError);
  const { snapshot, error, now } = feed;
  const sequence = useMemo(
    () =>
      network.routeStops
        .filter((s) => s.route_id === routeId)
        .sort((a, b) => a.sequence - b.sequence),
    [network, routeId],
  );
  const selectedId = sequence.some((s) => s.stop_id === stopId)
    ? stopId
    : (sequence[0]?.stop_id ?? "");
  return (
    <main>
      <PageHeading
        eyebrow={`CONOCE TU RECORRIDO · ${line.code}`}
        title={line.name}
        description="Explora el recorrido en cada sentido y consulta el horario de tu parada. Los servicios y horarios de esta red son simulados."
        icon="lines"
      >
        <FavoriteButton
          key={`${lineId}:${saved}`}
          kind="line"
          targetId={lineId}
          saved={saved}
        />
      </PageHeading>
      <div className="workspace">
        <section className="panel">
          <div className="panel-heading">
            <span>
              <BusFront size={19} />
            </span>
            <div>
              <h2>Tu línea, paso a paso</h2>
              <small>Selecciona un sentido y una parada</small>
            </div>
          </div>
          <label htmlFor="line-direction">Sentido del recorrido</label>
          <select
            id="line-direction"
            value={routeId}
            onChange={(e) => {
              setRouteId(e.target.value);
              setStopId("");
            }}
          >
            {routes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <h2 className="mt-6">Secuencia de paradas</h2>
          <ol className="space-y-2">
            {sequence.map((s, i) => (
              <li key={s.stop_id}>
                <button
                  className={`stop-choice ${selectedId === s.stop_id ? "selected" : ""}`}
                  onClick={() => setStopId(s.stop_id)}
                >
                  {i + 1}. {network.stops.find((p) => p.id === s.stop_id)?.name}
                  <span className="muted text-sm block">
                    +{s.elapsed_seconds / 60} min desde la primera parada
                  </span>
                </button>
              </li>
            ))}
          </ol>
          {!sequence.length && (
            <p className="notice">
              Este recorrido aún no tiene una secuencia registrada.
            </p>
          )}
        </section>
        <MapPanel
          network={network}
          journey={routeShapes[routeId] ?? null}
          selectedStopId={selectedId}
          onSelectStop={(id) => {
            if (sequence.some((s) => s.stop_id === id)) setStopId(id);
          }}
        />
      </div>
      {sequence.length > 0 &&
        !routeShapes[routeId]?.legs.every((l) => l.roadGeometry) && (
          <p className="notice mt-5">
            No hay trazado vial disponible para este recorrido. Se muestran sus
            puntos registrados sin unirlos con líneas rectas.
          </p>
        )}
      {sequence.length > 0 && (
        <section className="panel mt-6">
          <h2>
            Horarios en {network.stops.find((s) => s.id === selectedId)?.name}
          </h2>
          {error && <p className="notice">{error}</p>}
          <StopBoard
            network={network}
            stopId={selectedId}
            routeId={routeId}
            arrivals={error ? [] : snapshot.arrivals}
            now={now}
          />
        </section>
      )}
      <ServiceAlertPanel
        network={network}
        feed={feed}
        lineIds={[lineId]}
        stopIds={sequence.map((s) => s.stop_id)}
      />
    </main>
  );
}
