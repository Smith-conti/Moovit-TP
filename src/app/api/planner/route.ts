import { z } from "zod";
import { getNetwork } from "@/features/network/repository";
import { planAlternatives, timeSeconds } from "@/domain/routing/planner";
import { attachRoadGeometry } from "@/features/planner/road-geometry";
import { stopCandidates, stopOptions } from "@/domain/services/stop-options";
const input = z
  .object({
    origin: z.uuid(),
    destination: z.uuid(),
    departure: z.iso.datetime({ local: true, precision: -1 }),
    groupStops: z.boolean().optional().default(false),
  })
  .refine((v) => v.origin !== v.destination, "Selecciona paradas diferentes.");
export async function POST(request: Request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido." }, { status: 400 });
  }
  const parsed = input.safeParse(body);
  if (!parsed.success)
    return Response.json(
      { error: "Selecciona paradas diferentes y una fecha y hora válidas." },
      { status: 400 },
    );
  try {
    const network = await getNetwork();
    if (
      ![parsed.data.origin, parsed.data.destination].every((id) =>
        network.stops.some((s) => s.id === id),
      )
    )
      return Response.json({ error: "La parada no existe." }, { status: 400 });
    const seconds = timeSeconds(parsed.data.departure.slice(11));
    const options = parsed.data.groupStops ? stopOptions(network) : [];
    const origins = parsed.data.groupStops ? stopCandidates(options, parsed.data.origin) : [parsed.data.origin];
    const destinations = parsed.data.groupStops ? stopCandidates(options, parsed.data.destination) : [parsed.data.destination];
    if (origins.some((id) => destinations.includes(id))) return Response.json({ error: "Selecciona paraderos diferentes." }, { status: 400 });
    const journeys = planAlternatives(
      network,
      origins,
      destinations,
      seconds,
    ).map((j) => attachRoadGeometry(network, j)!);
    return Response.json({
      journey: journeys[0] ?? null,
      journeys,
      date: parsed.data.departure.slice(0, 10),
      timeZone: "America/Lima",
      isDemo: !network.provenance,
      estimated: Boolean(network.provenance),
      timingBasis: network.provenance ? "estimated-published-routes" : "demo-schedules",
    });
  } catch {
    return Response.json(
      { error: "No se pudo consultar la red de transporte." },
      { status: 503 },
    );
  }
}
