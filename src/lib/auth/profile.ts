import type { SupabaseClient, User } from "@supabase/supabase-js";
export async function ensureProfile(db: SupabaseClient, user: User) {
  const { error } = await db.from("profiles").upsert(
    {
      id: user.id,
      display_name: String(
        user.user_metadata?.display_name ??
          user.email?.split("@")[0] ??
          "Usuario",
      ).slice(0, 100),
    },
    { onConflict: "id", ignoreDuplicates: true },
  );
  return !error;
}
