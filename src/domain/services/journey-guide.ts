import type { Network, Stop } from "../entities/network";
import type { Journey } from "../routing/planner";
import { clock, distanceMeters } from "./transit";
export type GuideState = {
  legIndex: number;
  nextStopIndex: number;
  phase: "boarding" | "riding" | "transfer" | "complete";
};
export const initialGuide: GuideState = {
  legIndex: 0,
  nextStopIndex: 0,
  phase: "boarding",
};
export function boardGuide(state: GuideState): GuideState {
  return state.phase === "boarding" || state.phase === "transfer"
    ? { ...state, nextStopIndex: 1, phase: "riding" }
    : state;
}
export function advanceGuide(journey: Journey, state: GuideState): GuideState {
  if (state.phase !== "riding") return state;
  const leg = journey.legs[state.legIndex];
  if (state.nextStopIndex < leg.stopIds.length - 1)
    return { ...state, nextStopIndex: state.nextStopIndex + 1 };
  if (state.legIndex < journey.legs.length - 1)
    return {
      legIndex: state.legIndex + 1,
      nextStopIndex: 0,
      phase: "transfer",
    };
  return { ...state, phase: "complete" };
}
export function gpsAdvance(
  network: Network,
  journey: Journey,
  state: GuideState,
  point: Pick<Stop, "latitude" | "longitude"> & { accuracy: number },
): GuideState {
  if (state.phase !== "riding" || point.accuracy < 0 || point.accuracy > 100)
    return state;
  const target = network.stops.find(
    (s) => s.id === journey.legs[state.legIndex].stopIds[state.nextStopIndex],
  );
  return target && distanceMeters(target, point) <= 120
    ? advanceGuide(journey, state)
    : state;
}
export function guideMessage(
  network: Network,
  journey: Journey,
  state: GuideState,
) {
  const leg = journey.legs[state.legIndex],
    stop = (id: string) =>
      network.stops.find((s) => s.id === id)?.name ?? "Punto registrado";
  if (state.phase === "complete")
    return `Has llegado a ${stop(leg.to)}. Baja del vehículo y finaliza tu viaje.`;
  const route = network.routes.find((r) => r.id === leg.routeId);
  if (state.phase === "transfer")
    return `Baja en ${stop(leg.from)} y realiza el transbordo. Aborda ${route?.name ?? "el siguiente recorrido"} cuando llegue.`;
  if (state.phase === "boarding")
    return `Aborda ${route?.name ?? "el recorrido"} en ${stop(leg.from)}. Confirma cuando estés a bordo.`;
  if (state.nextStopIndex === leg.stopIds.length - 1)
    return `Próxima parada: ${stop(leg.to)}. Prepárate para bajar al acercarte.`;
  return `Continúa hasta ${stop(leg.stopIds[state.nextStopIndex])}. Después bajarás en ${stop(leg.to)}.`;
}
export function journeySteps(
  network: Network,
  journey: Journey,
  requestedDeparture: number,
) {
  const steps: { text: string; time: number }[] = [];
  let ready = requestedDeparture;
  const name = (id: string) =>
    network.stops.find((s) => s.id === id)?.name ?? "Punto registrado";
  for (const [index, leg] of journey.legs.entries()) {
    if (index)
      steps.push({
        text: `Transborda en ${name(leg.from)}. Reserva al menos 5 minutos para cambiar de recorrido.`,
        time: ready,
      });
    if (leg.departure > ready)
      steps.push({
        text: `Espera ${Math.ceil((leg.departure - ready) / 60)} minutos en ${name(leg.from)}.`,
        time: ready,
      });
    steps.push({
      text: `Aborda ${network.routes.find((r) => r.id === leg.routeId)?.name ?? "el recorrido"} en ${name(leg.from)}.`,
      time: leg.departure,
    });
    const origin = network.routeStops.find(
      (s) => s.route_id === leg.routeId && s.stop_id === leg.from,
    );
    for (const id of leg.stopIds.slice(1, -1)) {
      const stop = network.routeStops.find(
        (s) => s.route_id === leg.routeId && s.stop_id === id,
      );
      steps.push({
        text: `Pasa por ${name(id)}. Continúa en el mismo vehículo.`,
        time:
          leg.departure +
          (stop?.elapsed_seconds ?? 0) -
          (origin?.elapsed_seconds ?? 0),
      });
    }
    steps.push({
      text: `Baja en ${name(leg.to)}${index === journey.legs.length - 1 ? ". Has llegado a tu destino." : " para realizar el transbordo."}`,
      time: leg.arrival,
    });
    ready = leg.arrival;
  }
  return steps.map((s) => ({ ...s, label: `${clock(s.time)} · ${s.text}` }));
}
