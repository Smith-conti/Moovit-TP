import type { Network } from "../entities/network";
import type { Journey } from "../routing/planner";
import type { GuideState } from "./journey-guide";

export type TripAlert = { key: string; title: string; message: string };
export function tripAlert(network: Network, journey: Journey, state: GuideState, stopsBefore = 2): TripAlert | null {
  const leg = journey.legs[state.legIndex];
  if (!leg) return null;
  const stopName = (id: string) => network.stops.find((stop) => stop.id === id)?.name ?? "tu parada";
  if (state.phase === "complete") return { key: "complete", title: "Llegaste a tu destino", message: `Baja en ${stopName(leg.to)}. Tu viaje ha finalizado.` };
  if (state.phase === "transfer") return {
    key: `transfer:${state.legIndex}`, title: "Realiza tu transbordo",
    message: `Baja en ${stopName(leg.from)} y aborda ${network.routes.find((route) => route.id === leg.routeId)?.name ?? "el siguiente bus"}. Confirma el punto de embarque.`,
  };
  if (state.phase !== "riding") return null;
  const remaining = leg.stopIds.length - state.nextStopIndex;
  if (remaining < 1 || remaining > Math.max(1, Math.min(3, stopsBefore))) return null;
  const transfer = state.legIndex < journey.legs.length - 1;
  return {
    key: `prepare:${state.legIndex}:${remaining}`, title: transfer ? "Prepárate para transbordar" : "Prepárate para bajar",
    message: `${remaining === 1 ? "Falta 1 parada" : `Faltan ${remaining} paradas`} para ${stopName(leg.to)}.${transfer ? ` Allí cambia a ${network.routes.find((route) => route.id === journey.legs[state.legIndex + 1].routeId)?.name ?? "el siguiente bus"}.` : " Prepara tu descenso."}`,
  };
}
