"use client";
import { useEffect, useRef, useState } from "react";
import type { Network } from "@/domain/entities/network";
import type { Journey } from "@/domain/routing/planner";
import {
  initialGuide,
  boardGuide,
  advanceGuide,
  gpsAdvance,
  guideMessage,
  type GuideState,
} from "@/domain/services/journey-guide";
import { Button } from "@/components/ui/button";
import { notify, requestNotifications } from "@/lib/browser-notifications";
export function JourneyGuide({
  network,
  journey,
  onSimulationChange,
}: {
  network: Network;
  journey: Journey;
  onSimulationChange?: (active: boolean) => void;
}) {
  const [mode, setMode] = useState<"off" | "gps" | "simulation">("off"),
    [state, setState] = useState<GuideState>(initialGuide),
    [message, setMessage] = useState(""),
    [permissionMessage, setPermissionMessage] = useState("");
  const progress = useRef<GuideState>(initialGuide),
    watch = useRef<number | null>(null);
  function stopWatch() {
    if (watch.current !== null) {
      navigator.geolocation.clearWatch(watch.current);
      watch.current = null;
    }
  }
  useEffect(
    () => () => {
      if (watch.current !== null)
        navigator.geolocation.clearWatch(watch.current);
    },
    [],
  );
  useEffect(() => () => onSimulationChange?.(false), [onSimulationChange]);
  function update(next: GuideState) {
    if (next === progress.current) return;
    progress.current = next;
    setState(next);
    const text = guideMessage(network, journey, next);
    setMessage(text);
    notify(
      "¡Vamos! · Tu viaje",
      `${mode === "simulation" ? "Simulación: " : ""}${text}`,
      "journey-guide",
    );
    if (next.phase === "complete") stopWatch();
  }
  function start(nextMode: "gps" | "simulation") {
    stopWatch();
    progress.current = initialGuide;
    setState(initialGuide);
    setMessage(guideMessage(network, journey, initialGuide));
    setMode(nextMode);
    onSimulationChange?.(nextMode === "simulation");
    if (nextMode === "gps") {
      if (!navigator.geolocation) {
        setMessage(
          "No hay geolocalización disponible. Puedes usar la simulación manual.",
        );
        setMode("off");
        return;
      }
      watch.current = navigator.geolocation.watchPosition(
        (position) => {
          if (position.coords.accuracy > 100) {
            setMessage(
              "La ubicación tiene poca precisión. Espera una señal mejor; no se avanzará el viaje automáticamente.",
            );
            return;
          }
          const next = gpsAdvance(network, journey, progress.current, {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
          });
          if (next !== progress.current) {
            progress.current = next;
            setState(next);
            const text = guideMessage(network, journey, next);
            setMessage(text);
            notify("¡Vamos! · Tu viaje", text, "journey-guide");
            if (next.phase === "complete") stopWatch();
          } else setMessage(guideMessage(network, journey, progress.current));
        },
        (error) => {
          if (error.code === 1) {
            stopWatch();
            setMode("off");
            setMessage(
              "El permiso de ubicación fue denegado. Puedes usar la simulación manual.",
            );
          } else {
            // watchPosition may report temporary unavailability or timeouts;
            // keep the subscription so a subsequent GPS fix can recover.
            setMessage(
              "La ubicación está temporalmente no disponible. Esperando una nueva señal; también puedes confirmar los puntos manualmente.",
            );
          }
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
      );
    }
  }
  return (
    <section className="guide-panel mt-6" aria-label="Acompañamiento de viaje">
      <h3 className="font-semibold text-lg">¡Vamos! · Acompaña tu viaje</h3>
      <p className="text-sm muted mt-2">
        Recibe avisos para transbordar y bajar. La ubicación solo se usa en este
        dispositivo. Mantén esta pantalla abierta; los avisos dependen de los
        permisos y precisión del GPS.
      </p>
      {mode === "off" ? (
        <div className="flex flex-wrap gap-3 mt-4">
          <Button onClick={() => start("gps")}>
            Comenzar con mi ubicación
          </Button>
          <Button variant="outline" onClick={() => start("simulation")}>
            Simular recorrido
          </Button>
        </div>
      ) : (
        <>
          <p className="eyebrow mt-4">
            {mode === "simulation"
              ? "SIMULACIÓN EN MAPA · NO USA GPS"
              : "SEGUIMIENTO CON GPS"}
          </p>
          {mode === "simulation" && (
            <p className="text-sm mt-3">
              El vehículo avanza automáticamente en el mapa. Puedes pausar o
              reiniciar la animación allí. Los botones de abajo permiten ensayar
              los avisos de abordaje y transbordo.
            </p>
          )}
          <p role="status" className="notice mt-3">
            {message}
          </p>
          <p className="text-sm mt-3">
            Tramo {state.legIndex + 1} de {journey.legs.length}
          </p>
          <div className="flex flex-wrap gap-3 mt-4">
            {(state.phase === "boarding" || state.phase === "transfer") && (
              <Button onClick={() => update(boardGuide(progress.current))}>
                {mode === "simulation"
                  ? "Abordar en simulación"
                  : "Ya abordé el vehículo"}
              </Button>
            )}
            {state.phase === "riding" && (
              <Button
                variant="outline"
                onClick={() => update(advanceGuide(journey, progress.current))}
              >
                {mode === "simulation"
                  ? "Avanzar al siguiente punto"
                  : "Ya pasé el siguiente punto"}
              </Button>
            )}
            <Button
              variant="outline"
              onClick={() => {
                stopWatch();
                setMode("off");
                onSimulationChange?.(false);
                setMessage("Acompañamiento finalizado.");
              }}
            >
              Finalizar acompañamiento
            </Button>
          </div>
        </>
      )}
      <Button
        variant="outline"
        className="mt-4"
        onClick={async () => setPermissionMessage(await requestNotifications())}
      >
        Activar notificaciones del navegador
      </Button>
      <p role="status" className="text-sm mt-3">
        {permissionMessage}
      </p>
      {mode === "off" && message && (
        <p role="status" className="mt-3">
          {message}
        </p>
      )}
    </section>
  );
}
