"use client";
import Link from "next/link";
import type { Network } from "@/domain/entities/network";
import {
  clock,
  nextDepartures,
  stopTimetable,
  type Arrival,
} from "@/domain/services/transit";
export function StopBoard({
  network,
  stopId,
  arrivals,
  now,
  routeId,
  stopIds = [stopId],
}: {
  network: Network;
  stopId: string;
  arrivals: Arrival[];
  now: Date;
  routeId?: string;
  stopIds?: string[];
}) {
  if (network.provenance && network.routes.some((route) => route.service && network.routeStops.some((stop) => stopIds.includes(stop.stop_id) && stop.route_id === route.id))) {
    const routes = network.routes.filter((route) => (!routeId || route.id === routeId) && route.service && network.routeStops.some((stop) => stopIds.includes(stop.stop_id) && stop.route_id === route.id));
    return <div className="mt-4"><h3>Servicio referencial por línea</h3><p className="notice mt-3">Sin llegadas en vivo ni salidas exactas verificadas. El planificador estima una espera de 5 minutos y reparte la duración publicada entre paradas.</p><ul className="space-y-3 mt-4">{routes.map((route) => <li key={route.id}><Link className="underline" href={`/lineas/${route.line_id}`}>{route.name}</Link><p className="muted">{route.service!.hoursConfirmed ? `${clock(route.service!.start)}–${clock(route.service!.end)} · franja publicada desde cabecera` : "Batman: cierre de servicio por confirmar; cálculo limitado a la franja matinal 05:30–10:30"}</p><a className="underline" href={route.sourceUrl} target="_blank" rel="noreferrer">Recorrido y horario publicados</a></li>)}</ul></div>;
  }
  const upcoming = nextDepartures(
    network,
    stopId,
    arrivals,
    now,
    routeId ? 1000 : 6,
  )
    .filter((d) => !routeId || d.routeId === routeId)
    .slice(0, 6);
  const timetable = stopTimetable(network, stopId, routeId);
  return (
    <div className="mt-4">
      <h3 className="font-semibold">Próximas llegadas</h3>
      <p className="text-sm muted mb-3">
        Hora de Lima · verde: tiempo real; negro: programado; ámbar: estimación
        simulada.
      </p>
      {upcoming.length ? (
        <ul className="space-y-3">
          {upcoming.map((d, i) => (
            <li
              className="departure-row"
              key={`${d.routeId}-${d.time}-${d.dayOffset}-${i}`}
            >
              <div>
                <Link
                  href={`/lineas/${d.lineId}`}
                  className="font-semibold underline"
                >
                  {network.lines.find((l) => l.id === d.lineId)?.code} ·{" "}
                  {network.routes.find((r) => r.id === d.routeId)?.name}
                </Link>
                <p className="text-sm muted">{d.source}</p>
                {d.observedAt && (
                  <p className="text-sm muted">
                    Actualizado{" "}
                    {new Intl.DateTimeFormat("es-PE", {
                      timeZone: "America/Lima",
                      hour: "2-digit",
                      minute: "2-digit",
                    }).format(new Date(d.observedAt))}{" "}
                    · Vigente hasta{" "}
                    {new Intl.DateTimeFormat("es-PE", {
                      timeZone: "America/Lima",
                      hour: "2-digit",
                      minute: "2-digit",
                    }).format(new Date(d.validUntil!))}
                  </p>
                )}
              </div>
              <div className={`departure-time ${d.kind}`}>
                <strong>
                  {d.dayOffset ? "Mañana " : ""}
                  {clock(d.time)}
                </strong>
                <span className="block text-sm">
                  {d.kind === "realtime"
                    ? "Tiempo real"
                    : d.kind === "simulated"
                      ? "Simulada"
                      : "Programado · simulado"}
                </span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="notice">No hay horarios disponibles para este punto.</p>
      )}
      <details className="mt-5">
        <summary className="cursor-pointer font-semibold text-teal-800">
          Horario completo de esta parada
        </summary>
        {timetable.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Línea y sentido</th>
                  <th>Hora programada</th>
                </tr>
              </thead>
              <tbody>
                {timetable.map((d, i) => (
                  <tr key={i}>
                    <td>
                      {network.routes.find((r) => r.id === d.routeId)?.name}
                    </td>
                    <td>{clock(d.time)} · simulado</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">Horario no disponible.</p>
        )}
      </details>
    </div>
  );
}
