"use client";
import { useEffect, useRef, useState } from "react";
import type { Network } from "@/domain/entities/network";
import {
  relevantAlerts,
  type ServiceSnapshot,
} from "@/domain/services/transit";
import { Button } from "@/components/ui/button";
import { requestNotifications, notify } from "@/lib/browser-notifications";
import { useServiceFeed } from "./use-service-feed";
import { Bell } from "lucide-react";
type AlertScope = {
  network: Network;
  lineIds: string[];
  stopIds: string[];
  personal?: boolean;
};
export function AlertCenter({
  initial,
  initialError,
  ...scope
}: AlertScope & {
  initial: ServiceSnapshot;
  initialError?: string;
}) {
  const feed = useServiceFeed(initial, initialError);
  return <ServiceAlertPanel {...scope} feed={feed} />;
}
export function ServiceAlertPanel({
  network,
  feed,
  lineIds,
  stopIds,
  personal = false,
}: AlertScope & { feed: ReturnType<typeof useServiceFeed> }) {
  const { snapshot, error, now } = feed;
  const alerts = relevantAlerts(snapshot.alerts, lineIds, stopIds, now);
  const [enabled, setEnabled] = useState(false),
    [message, setMessage] = useState("");
  const seen = useRef(new Set<string>());
  useEffect(() => {
    if (!enabled || error) return;
    for (const alert of alerts) {
      const key = JSON.stringify([
        alert.id,
        alert.title,
        alert.description,
        alert.starts_at,
        alert.ends_at,
      ]);
      if (!seen.current.has(key)) {
        seen.current.add(key);
        notify(
          "Cambio de servicio",
          `${alert.is_demo ? "Aviso simulado: " : ""}${alert.title}`,
          `service-${alert.id}`,
        );
      }
    }
  }, [enabled, error, alerts]);
  return (
    <section
      className="panel service-center mt-6"
      aria-label={personal ? "Alertas de tus favoritos" : "Estado del servicio"}
    >
      <div className="flex justify-between items-start gap-4 flex-wrap">
        <h2 className="service-center-heading">
          <Bell size={18} />
          {personal ? "Cambios de tus favoritos" : "Estado del servicio"}
        </h2>
        {personal && (
          <Button
            variant="outline"
            onClick={async () => {
              if (enabled) {
                setEnabled(false);
                setMessage("Avisos del navegador desactivados.");
                return;
              }
              for (const a of alerts)
                seen.current.add(
                  JSON.stringify([
                    a.id,
                    a.title,
                    a.description,
                    a.starts_at,
                    a.ends_at,
                  ]),
                );
              const result = await requestNotifications();
              setMessage(result);
              setEnabled(
                typeof Notification !== "undefined" &&
                  Notification.permission === "granted",
              );
            }}
          >
            {enabled ? "Desactivar avisos" : "Activar avisos de mis líneas"}
          </Button>
        )}
      </div>
      {error && (
        <p className="notice" role="status">
          {error} No se puede confirmar el estado actual.
        </p>
      )}
      {network.provenance && <p className="notice mt-3">Estas líneas no disponen de una fuente conectada de alertas ni posiciones en vivo. Confirma cambios de servicio con el operador.</p>}
      {!error && alerts.length === 0 && (
        <p className="muted">
          No hay avisos vigentes para esta selección. Esto no confirma la
          operación de servicios reales.
        </p>
      )}
      <div className="space-y-3">
        {alerts.map((alert) => (
          <article key={alert.id} className="service-alert">
            <strong>{alert.title}</strong>
            <p>{alert.description}</p>
            <p className="text-sm mt-2">
              {alert.is_demo ? "Aviso simulado" : "Aviso de servicio"} ·{" "}
              {alert.line_id
                ? network.lines.find((l) => l.id === alert.line_id)?.name
                : "Red general"}
              {alert.stop_id
                ? ` · ${network.stops.find((s) => s.id === alert.stop_id)?.name}`
                : ""}
            </p>
            <p className="text-sm">
              Vigente hasta{" "}
              {new Intl.DateTimeFormat("es-PE", {
                timeZone: "America/Lima",
                dateStyle: "short",
                timeStyle: "short",
              }).format(new Date(alert.ends_at))}
            </p>
          </article>
        ))}
      </div>
      <p role="status" className="text-sm mt-3">
        {message}
      </p>
      <p className="muted text-sm mt-3">
        Consulta:{" "}
        {new Intl.DateTimeFormat("es-PE", {
          timeZone: "America/Lima",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }).format(new Date(snapshot.updatedAt))}{" "}
        · Actualización cada 30 segundos.
        {personal
          ? " Los avisos requieren mantener esta pantalla abierta."
          : ""}
      </p>
    </section>
  );
}
