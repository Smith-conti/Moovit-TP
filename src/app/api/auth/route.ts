import { z } from "zod";
import { supabaseServer, isConfigured } from "@/lib/supabase/server";
import { HttpError, sameOrigin, readJson, failure } from "@/lib/http";
import { ensureProfile } from "@/lib/auth/profile";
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
    if (body?.action === "resend") {
      const email = z.email().max(254).safeParse(body.email);
      if (!email.success)
        throw new HttpError(
          400,
          "Introduce un correo válido para reenviar la confirmación.",
        );
      const { error } = await db.auth.resend({
        type: "signup",
        email: email.data,
        options: {
          emailRedirectTo: new URL("/auth/callback", request.url).toString(),
        },
      });
      if (error)
        throw new HttpError(
          error.status === 429 ? 429 : 400,
          error.status === 429
            ? "Espera unos minutos antes de solicitar otro correo."
            : "No se pudo reenviar la confirmación. Revisa la configuración de correo en Supabase.",
        );
      return Response.json(
        { ok: true, confirmationRequired: true },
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
      const { data, error } = await db.auth.signInWithPassword({
        email,
        password,
      });
      if (error)
        throw new HttpError(
          error.status === 429 ? 429 : 400,
          error.code === "email_not_confirmed"
            ? "Confirma tu correo antes de iniciar sesión. Puedes reenviar el enlace desde este formulario."
            : error.status === 429
              ? "Demasiados intentos. Espera unos minutos."
              : "No se pudo iniciar sesión. Si aún no tienes una cuenta, selecciona Crear cuenta; de lo contrario revisa tus datos.",
        );
      if (data?.user) await ensureProfile(db, data.user);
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
        error.code === "signup_disabled"
          ? "El registro está deshabilitado en Supabase. Habilita el registro por correo en Authentication."
          : error.code === "email_provider_disabled"
            ? "El proveedor Email está deshabilitado en Supabase."
            : error.status === 429
              ? "Se alcanzó el límite de correos o intentos. Espera unos minutos y vuelve a intentar."
              : error.code === "email_address_invalid"
                ? "Supabase rechazó la dirección de correo. Utiliza un correo válido que puedas confirmar."
                : "No se pudo completar el registro. Revisa los requisitos de contraseña y la configuración de correo de Supabase.",
      );
    if (data.session && data.user) await ensureProfile(db, data.user);
    return Response.json(
      { ok: true, confirmationRequired: !data.session },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return failure(error);
  }
}
