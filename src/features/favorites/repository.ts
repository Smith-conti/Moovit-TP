import { supabaseServer } from "@/lib/supabase/server";
export async function getFavorites() {
  const db = await supabaseServer();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return [];
  const { data, error } = await db
    .from("favorites")
    .select("id,line_id,stop_id")
    .eq("user_id", user.id);
  if (error) throw new Error("No se pudieron cargar tus favoritos.");
  return data ?? [];
}
