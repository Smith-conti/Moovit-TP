import { redirect } from "next/navigation";
import { isConfigured, supabaseServer } from "@/lib/supabase/server";
import { AuthForm } from "@/features/auth/auth-form";
import { headers } from "next/headers";
import { presentationLogin } from "@/lib/auth/presentation-login";
import { AuthStory } from "@/features/auth/auth-story";
export const dynamic = "force-dynamic";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ confirmation?: string }>;
}) {
  if (isConfigured()) {
    const db = await supabaseServer();
    const {
      data: { user },
    } = await db.auth.getUser();
    if (user) redirect("/favoritos");
  }
  const params = await searchParams;
  return (
    <main className="auth-layout">
      <AuthStory />
      <div className="auth-form-wrap">
        <AuthForm
          configured={isConfigured()}
          confirmationError={params.confirmation === "error"}
          presentation={presentationLogin((await headers()).get("host") ?? "")}
        />
      </div>
    </main>
  );
}
