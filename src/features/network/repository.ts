import { supabaseServer } from "@/lib/supabase/server";
import type { Network } from "@/domain/entities/network";
export async function getNetwork(): Promise<Network> {
  const db = await supabaseServer();
  const [stops, lines, routes, routeStops, schedules] = await Promise.all([
    db.from("stops").select("id,name,latitude,longitude").order("name"),
    db.from("lines").select("id,code,name,color").order("code"),
    db.from("routes").select("id,line_id,name"),
    db
      .from("route_stops")
      .select("route_id,stop_id,sequence,elapsed_seconds")
      .order("sequence"),
    db.from("schedules").select("id,route_id,departure_time"),
  ]);
  for (const result of [stops, lines, routes, routeStops, schedules])
    if (result.error)
      throw new Error(
        "No se pudo cargar la red. Revisa las migraciones y la conexión a Supabase.",
      );
  return {
    stops: stops.data!,
    lines: lines.data!,
    routes: routes.data!,
    routeStops: routeStops.data!,
    schedules: schedules.data!,
  };
}
