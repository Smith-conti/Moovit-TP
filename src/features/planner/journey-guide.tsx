"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { BellRing, BusFront, MapPin } from "lucide-react";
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
import { tripAlert, type TripAlert } from "@/domain/services/trip-alerts";
export function JourneyGuide({
  network,
  journey,
  onSimulationChange,
  simulationCompletion = 0,
}: {
  network: Network;
  journey: Journey;
  onSimulationChange?: (active: boolean) => void;
  simulationCompletion?: number;
}) {
  const [mode, setMode] = useState<"off" | "gps" | "simulation">("off"),
    [state, setState] = useState<GuideState>(initialGuide),
    [message, setMessage] = useState(""),
    [permissionMessage, setPermissionMessage] = useState("");
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [nativeEnabled, setNativeEnabled] = useState(false);
  const [stopsBefore, setStopsBefore] = useState(2);
  const [activeAlert, setActiveAlert] = useState<TripAlert | null>(null);
  const [automatic, setAutomatic] = useState(false);
  const [paused, setPaused] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const leg = journey.legs[state.legIndex];
  const remaining = state.phase === "complete" ? 0 : leg.stopIds.length - (state.phase === "riding" ? state.nextStopIndex : 1);
  const destination = network.stops.find((stop) => stop.id === leg.to)?.name ?? "Tu destino";
  const totalStops = journey.legs.reduce((total, item) => total + item.stopIds.length - 1, 0);
  const passedStops = journey.legs.slice(0, state.legIndex).reduce((total, item) => total + item.stopIds.length - 1, 0) + (state.phase === "complete" ? leg.stopIds.length - 1 : Math.max(0, state.nextStopIndex - 1));
  useEffect(() => {
    if (activeAlert && !dialog.current?.open) dialog.current?.showModal();
    else if (!activeAlert) dialog.current?.close();
  }, [activeAlert]);
  const simulationTick = useEffectEvent(() => update(advanceGuide(journey, progress.current)));
  useEffect(() => {
    if (mode !== "simulation" || !automatic || paused || activeAlert || state.phase !== "riding") return;
    const timer = window.setInterval(() => simulationTick(), 3000);
    return () => window.clearInterval(timer);
  }, [mode, automatic, paused, activeAlert, state.phase]);
  const seenAlerts = useRef(new Set<string>());
  const alertSettings = useRef({ enabled: true, native: false, stopsBefore: 2 });
  const progress = useRef<GuideState>(initialGuide),
    watch = useRef<number | null>(null);
  const lastSimulationCompletion = useRef(simulationCompletion);
  const finishMapSimulation = useEffectEvent(() => {
    if (mode !== "simulation") return;
    const legIndex = journey.legs.length - 1;
    // A replay of the map animation must announce arrival again.
    seenAlerts.current.delete("complete");
    update({ legIndex, nextStopIndex: journey.legs[legIndex].stopIds.length - 1, phase: "complete" });
  });
  useEffect(() => {
    if (lastSimulationCompletion.current === simulationCompletion) return;
    lastSimulationCompletion.current = simulationCompletion;
    finishMapSimulation();
  }, [simulationCompletion]);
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
  function announce(next: GuideState) {
    const settings = alertSettings.current;
    const alert = settings.enabled ? tripAlert(network, journey, next, settings.stopsBefore) : null;
    if (!alert || seenAlerts.current.has(alert.key)) return;
    setActiveAlert(alert);
    seenAlerts.current.add(alert.key);
    if (settings.native) notify(alert.title, alert.message, `trip-${alert.key}`);
  }
  function update(next: GuideState) {
    if (next === progress.current) return;
    progress.current = next;
    setState(next);
    const text = guideMessage(network, journey, next);
    setMessage(text);
    announce(next);
    if (next.phase === "complete") stopWatch();
  }
  function start(nextMode: "gps" | "simulation", auto = false) {
    stopWatch();
    seenAlerts.current.clear();
    setActiveAlert(null);
    progress.current = initialGuide;
    setState(initialGuide);
    setMessage(guideMessage(network, journey, initialGuide));
    setMode(nextMode);
    setAutomatic(auto);
    setPaused(false);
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
            announce(next);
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
      <div className="guide-heading"><span className="guide-symbol"><BusFront size={24} aria-hidden="true" /></span><div><h3 className="font-semibold text-lg">Acompaña tu viaje</h3></div></div>
      <p className="text-sm muted mt-2">
        Ensaya tu recorrido y recibe avisos antes de bajar o cambiar de bus. En la simulación, cada paradero avanza cada 3 segundos; no representa un viaje en vivo.
      </p>
      <div className="guide-progress-card"><div className="guide-destination"><MapPin size={19} aria-hidden="true" /><div><span className="guide-kicker">{state.legIndex < journey.legs.length - 1 ? "PRÓXIMO TRANSBORDO" : "TU DESTINO"}</span><strong>{destination}</strong></div></div><div className="guide-progress-meta"><span>Tramo {state.legIndex + 1} de {journey.legs.length}</span><strong>{state.phase === "complete" ? "Llegaste" : `${remaining} paraderos restantes`}</strong></div><progress aria-label="Avance del viaje" value={passedStops} max={Math.max(1, totalStops)} /></div>
      <details className="guide-settings"><summary>Configurar avisos del viaje</summary><fieldset className="mt-4" aria-label="Alertas del viaje">
        <legend className="font-semibold">Alertas para bajar y transbordar</legend>
        <label className="flex gap-2 items-center"><input type="checkbox" checked={alertsEnabled} onChange={(event) => {
          setAlertsEnabled(event.target.checked);
          alertSettings.current.enabled = event.target.checked;
          if (!event.target.checked) { setActiveAlert(null); setNativeEnabled(false); alertSettings.current.native = false; }
        }} />Activar avisos del viaje</label>
        <label htmlFor="trip-alert-stops" className="mt-3 block">Avisarme antes de bajar</label>
        <select id="trip-alert-stops" disabled={!alertsEnabled} value={stopsBefore} onChange={(event) => { const value = Number(event.target.value); setStopsBefore(value); alertSettings.current.stopsBefore = value; seenAlerts.current.clear(); }}>
          <option value={1}>1 parada antes</option><option value={2}>2 paradas antes</option><option value={3}>3 paradas antes</option>
        </select>
        <p className="muted text-sm mt-3">{network.provenance ? "Los avisos siguen las paradas que confirmes manualmente. No detectan automáticamente la ubicación del bus." : "Los avisos siguen tu avance con GPS o los puntos confirmados manualmente."} Mantén esta pantalla abierta.</p>
        <Button variant="outline" className="mt-3" disabled={!alertsEnabled} onClick={() => {
          const preview = { key: "preview", title: "Prueba de alerta", message: "Así recibirás los avisos para bajar y cambiar de bus durante tu viaje." };
          setActiveAlert(preview);
          if (nativeEnabled) notify(preview.title, preview.message, "trip-preview");
        }}>Probar aviso</Button>
      </fieldset></details>
      <dialog ref={dialog} className="trip-alert-dialog" aria-labelledby="trip-alert-title" aria-describedby="trip-alert-message" onCancel={(event) => { event.preventDefault(); setActiveAlert(null); }}>
        {activeAlert && <><div role="alert"><span className="trip-alert-symbol"><BellRing size={30} aria-hidden="true" /></span><span className="guide-kicker">{mode === "simulation" ? "AVISO DE SIMULACIÓN" : "AVISO DEL VIAJE"}</span><h2 id="trip-alert-title">{activeAlert.title}</h2><p id="trip-alert-message">{activeAlert.message}</p></div>{automatic && state.phase === "riding" && <p className="muted text-sm">La simulación está detenida mientras lees este aviso.</p>}<Button onClick={() => setActiveAlert(null)}>{automatic && state.phase === "riding" ? "Entendido, continuar simulación" : "Entendido"}</Button></>}
      </dialog>
      {mode === "off" ? (
        <div className="flex flex-wrap gap-3 mt-4">
          <Button onClick={() => start("simulation", true)}>Simular recorrido</Button>
          <Button onClick={() => start("gps")} disabled={Boolean(network.provenance)}>
            Comenzar con mi ubicación
          </Button>
          <Button variant="outline" onClick={() => start("simulation")}>
            Seguir recorrido manualmente
          </Button>
        </div>
      ) : (
        <>
          <p className="eyebrow mt-4">
            {mode === "simulation"
              ? automatic ? "SIMULACIÓN AUTOMÁTICA · NO USA GPS" : "RECORRIDO MANUAL · NO USA GPS"
              : "SEGUIMIENTO CON GPS"}
          </p>
          {mode === "simulation" && (
            <p className="text-sm mt-3">
              {automatic ? <>Confirma el abordaje para comenzar. El recorrido avanza por paraderos y se detiene en cada alerta y transbordo.</> : network.provenance ? <>Usa los botones para seguir las paradas del itinerario y confirmar el abordaje y los transbordos.</> : <>El vehículo avanza automáticamente en el mapa. Puedes pausar o
              reiniciar la animación allí. Los botones de abajo permiten ensayar
              los avisos de abordaje y transbordo.</>}
            </p>
          )}
          <p role="status" className="notice mt-3">
            {message}
          </p>
          <p className="text-sm mt-3">
            Tramo {state.legIndex + 1} de {journey.legs.length}
          </p>
          <div className="flex flex-wrap gap-3 mt-4">
            {automatic && state.phase === "riding" && <Button variant="outline" aria-pressed={paused} onClick={() => setPaused((value) => !value)}>{paused ? "Reanudar simulación" : "Pausar simulación"}</Button>}
            {(state.phase === "boarding" || state.phase === "transfer") && (
              <Button onClick={() => update(boardGuide(progress.current))}>
                {mode === "simulation" && !network.provenance
                  ? "Abordar en simulación"
                  : "Ya abordé el vehículo"}
              </Button>
            )}
            {state.phase === "riding" && (
              <Button
                variant="outline"
                onClick={() => update(advanceGuide(journey, progress.current))}
              >
                {network.provenance ? "Confirmar siguiente parada" : mode === "simulation"
                  ? "Avanzar al siguiente punto"
                  : "Ya pasé el siguiente punto"}
              </Button>
            )}
            <Button
              variant="outline"
              onClick={() => {
                stopWatch();
                setMode("off");
                setActiveAlert(null);
                onSimulationChange?.(false);
                setMessage("Acompañamiento finalizado.");
              }}
            >
              Finalizar acompañamiento
            </Button>
          </div>
        </>
      )}
      {network.provenance && <p className="muted text-sm mt-3">Recorrido disponible en modo manual. El avance por GPS está desactivado hasta verificar las coordenadas de embarque; no hay animación vehicular para estas líneas.</p>}
      <Button
        variant="outline"
        className="mt-4"
        disabled={!alertsEnabled}
        aria-pressed={nativeEnabled}
        onClick={async () => {
          if (nativeEnabled) { setNativeEnabled(false); alertSettings.current.native = false; setPermissionMessage("Notificaciones de este viaje desactivadas. Los avisos continúan en pantalla."); return; }
          setPermissionMessage(await requestNotifications());
          const granted = alertSettings.current.enabled && typeof Notification !== "undefined" && Notification.permission === "granted";
          setNativeEnabled(granted);
          alertSettings.current.native = granted;
        }}
      >
        {nativeEnabled ? "Desactivar notificaciones del viaje" : "Activar notificaciones del navegador"}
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
