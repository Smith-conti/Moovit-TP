import { supabaseServer } from "@/lib/supabase/server";
import type { Network } from "@/domain/entities/network";
import { buildCuscoNetwork } from "./cusco-network";
import { isConfigured } from "@/lib/supabase/server";
export async function getNetwork(): Promise<Network> {
  const reference = buildCuscoNetwork();
  if (!isConfigured()) return reference;
  try {
  const db = await supabaseServer();
  const [stops, lines, routes, routeStops, schedules] = await Promise.all([
    db.from("stops").select("id,name,latitude,longitude").order("name").abortSignal(AbortSignal.timeout(4000)),
    db.from("lines").select("id,code,name,color").order("code").abortSignal(AbortSignal.timeout(4000)),
    db.from("routes").select("id,line_id,name").abortSignal(AbortSignal.timeout(4000)),
    db
      .from("route_stops")
      .select("route_id,stop_id,sequence,elapsed_seconds")
      .order("sequence").abortSignal(AbortSignal.timeout(4000)),
    db.from("schedules").select("id,route_id,departure_time").abortSignal(AbortSignal.timeout(4000)),
  ]);
  for (const result of [stops, lines, routes, routeStops, schedules])
    if (result.error)
      throw new Error(
        "No se pudo cargar la red. Revisa las migraciones y la conexión a Supabase.",
      );
  // Keep administrator-created services, but replace the legacy D1/D2/D3
  // demonstration network and avoid duplicating the published operators.
  const extraLines = lines.data!.filter((line) => !["D1", "D2", "D3", ...reference.lines.map((l) => l.code)].includes(line.code));
  const extraRoutes = routes.data!.filter((route) => extraLines.some((line) => line.id === route.line_id));
  const extraRouteStops = routeStops.data!.filter((s) => extraRoutes.some((r) => r.id === s.route_id));
  return { ...reference,
    lines: [...reference.lines, ...extraLines], routes: [...reference.routes, ...extraRoutes],
    stops: [...reference.stops, ...stops.data!.filter((s) => extraRouteStops.some((rs) => rs.stop_id === s.id))],
    routeStops: [...reference.routeStops, ...extraRouteStops],
    schedules: schedules.data!.filter((s) => extraRoutes.some((r) => r.id === s.route_id)),
  };
  } catch {
    // Public routes remain usable when the optional account backend is down.
    return reference;
  }
}
