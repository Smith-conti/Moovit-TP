import { NextResponse } from "next/server";
import { supabaseServer, isConfigured } from "@/lib/supabase/server";
import { ensureProfile } from "@/lib/auth/profile";
export async function GET(request: Request) {
  const url = new URL(request.url);
  if (isConfigured()) {
    const db = await supabaseServer();
    const code = url.searchParams.get("code"),
      hash = url.searchParams.get("token_hash");
    if (code) {
      const { data, error } = await db.auth.exchangeCodeForSession(code);
      if (!error) {
        if (data.user) await ensureProfile(db, data.user);
        return NextResponse.redirect(new URL("/favoritos", url));
      }
    } else if (hash && url.searchParams.get("type") === "email") {
      const { data, error } = await db.auth.verifyOtp({
        token_hash: hash,
        type: "email",
      });
      if (!error) {
        if (data.user) await ensureProfile(db, data.user);
        return NextResponse.redirect(new URL("/favoritos", url));
      }
    }
  }
  return NextResponse.redirect(new URL("/login?confirmation=error", url));
}
