import { z } from "zod";
import { supabaseServer, isConfigured } from "@/lib/supabase/server";
import { HttpError, sameOrigin, readJson, failure } from "@/lib/http";
const credentials = z.object({
  action: z.enum(["login", "signup"]),
  email: z.email().max(254),
  password: z.string().min(8).max(128),
});
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    if (!isConfigured())
      throw new HttpError(503, "Supabase no está configurado.");
    const body = await readJson(request),
      db = await supabaseServer();
    if (body?.action === "logout") {
      const { error } = await db.auth.signOut();
      if (error) throw new HttpError(503, "No se pudo cerrar la sesión.");
      return Response.json(
        { ok: true },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    const parsed = credentials.safeParse(body);
    if (!parsed.success)
      throw new HttpError(
        400,
        "Introduce un correo válido y una contraseña de 8 a 128 caracteres.",
      );
    const { action, email, password } = parsed.data;
    if (action === "login") {
      const { error } = await db.auth.signInWithPassword({ email, password });
      if (error)
        throw new HttpError(
          error.status === 429 ? 429 : 400,
          "No se pudo iniciar sesión. Revisa tus datos y confirma tu correo.",
        );
      return Response.json(
        { ok: true },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    const { data, error } = await db.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: new URL("/auth/callback", request.url).toString(),
      },
    });
    if (error)
      throw new HttpError(
        error.status === 429 ? 429 : 400,
        "No se pudo completar el registro. Revisa tus datos o intenta más tarde.",
      );
    return Response.json(
      { ok: true, confirmationRequired: !data.session },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return failure(error);
  }
}
