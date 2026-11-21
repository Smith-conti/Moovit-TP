import { supabaseServer, isConfigured } from "@/lib/supabase/server";
import { HttpError } from "@/lib/http";
export async function requireUser(admin = false) {
  if (!isConfigured())
    throw new HttpError(503, "Supabase no está configurado.");
  const db = await supabaseServer();
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error || !user) throw new HttpError(401, "Inicia sesión para continuar.");
  if (admin) {
    const { data, error } = await db.rpc("is_admin");
    if (error || data !== true)
      throw new HttpError(403, "No tienes permisos de administración.");
  }
  return { db, user };
}
