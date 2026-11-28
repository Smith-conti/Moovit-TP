import { supabaseServer } from "@/lib/supabase/server";
import type { ServiceSnapshot } from "@/domain/services/transit";
import { isConfigured } from "@/lib/supabase/server";
export async function getServiceSnapshot(): Promise<ServiceSnapshot> {
  if (!isConfigured()) return { arrivals: [], alerts: [], updatedAt: new Date().toISOString() };
  const db = await supabaseServer(),
    updatedAt = new Date().toISOString();
  const [arrivals, alerts] = await Promise.all([
    db
      .from("arrivals")
      .select(
        "id,route_id,stop_id,observed_at,expected_at,valid_until,source,is_demo",
      )
      .lte("observed_at", updatedAt)
      .gt("valid_until", updatedAt)
      .order("expected_at")
      .limit(200),
    db
      .from("service_alerts")
      .select("id,title,description,line_id,stop_id,starts_at,ends_at,is_demo")
      .lte("starts_at", updatedAt)
      .gt("ends_at", updatedAt)
      .order("starts_at", { ascending: false })
      .limit(100),
  ]);
  if (arrivals.error || alerts.error)
    throw new Error(
      "No se pudieron actualizar las llegadas y alertas. Se mantienen los horarios programados.",
    );
  return {
    arrivals: arrivals.data ?? [],
    alerts: alerts.data ?? [],
    updatedAt,
  };
}
export async function serviceOrUnavailable() {
  try {
    return { snapshot: await getServiceSnapshot(), serviceError: undefined };
  } catch {
    return {
      snapshot: {
        arrivals: [],
        alerts: [],
        updatedAt: new Date().toISOString(),
      } as ServiceSnapshot,
      serviceError:
        "No se pudieron consultar las llegadas ni el estado del servicio. Puedes consultar horarios programados.",
    };
  }
}
