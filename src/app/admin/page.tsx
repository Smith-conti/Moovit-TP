import { notFound } from "next/navigation";
import { isConfigured, supabaseServer } from "@/lib/supabase/server";
import { getNetwork } from "@/features/network/repository";
import { AdminPanel } from "@/features/admin/admin-panel";
import { PageHeading } from "@/components/layout/page-heading";
import { BusFront, MapPin, Route, ShieldCheck } from "lucide-react";
export const dynamic = "force-dynamic";
export default async function Admin() {
  if (!isConfigured()) notFound();
  const db = await supabaseServer();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) notFound();
  const { data, error } = await db.rpc("is_admin");
  if (error || data !== true) notFound();
  const network = await getNetwork();
  return (
    <main>
      <PageHeading
        eyebrow="GESTIONA LA RED"
        title="Administración"
        description="Organiza líneas, puntos y horarios. Los cambios se reflejan en el catálogo y el planificador."
        icon="settings"
      >
        <span className="metric-pill">
          <ShieldCheck size={18} />
          Acceso administrativo
        </span>
      </PageHeading>
      <div className="admin-summary">
        <span className="metric-pill">
          <BusFront size={19} />
          <strong>{network.lines.length}</strong> líneas
        </span>
        <span className="metric-pill">
          <MapPin size={19} />
          <strong>{network.stops.length}</strong> puntos
        </span>
        <span className="metric-pill">
          <Route size={19} />
          <strong>{network.routes.length}</strong> recorridos
        </span>
      </div>
      <div className="admin-workspace">
        <AdminPanel network={network} />
      </div>
    </main>
  );
}
