import Link from "next/link";
import { UserRound } from "lucide-react";
import { isConfigured, supabaseServer } from "@/lib/supabase/server";
import { AccountMenu } from "./account-menu";

export async function HeaderAccount() {
  let authenticated = false;
  if (isConfigured()) {
    try {
      const db = await supabaseServer();
      const { data: { user } } = await db.auth.getUser();
      authenticated = Boolean(user);
    } catch {
      // Keep public navigation available if the account service is unavailable.
    }
  }
  if (authenticated) return <AccountMenu />;
  return <Link className="account-link" href="/favoritos" aria-label="Mi cuenta y favoritos"><UserRound size={18} aria-hidden="true" /><span>Mi cuenta</span></Link>;
}
