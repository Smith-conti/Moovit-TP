import { notFound } from "next/navigation";
import { isConfigured, supabaseServer } from "@/lib/supabase/server";
import { getNetwork } from "@/features/network/repository";
import { AdminPanel } from "@/features/admin/admin-panel";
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
  return (
    <main>
      <h1>Administración</h1>
      <p className="muted">
        Gestiona la red de prueba. Los cambios se reflejan en el catálogo y el
        planificador.
      </p>
      <AdminPanel network={await getNetwork()} />
    </main>
  );
}
