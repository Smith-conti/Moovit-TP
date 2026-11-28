"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { UserRound } from "lucide-react";
export function AuthForm({
  configured,
  confirmationError,
  presentation,
}: {
  configured: boolean;
  confirmationError: boolean;
  presentation?: { email: string; password: string; username?: string };
}) {
  const [signup, setSignup] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(
      confirmationError
        ? "El enlace de confirmación es inválido o ha vencido. Solicita un nuevo registro o intenta iniciar sesión."
        : "",
    );
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const form = new FormData(e.currentTarget);
    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: signup ? "signup" : "login",
          email: !signup && presentation?.username && String(form.get("email")).trim().toLowerCase() === presentation.username.toLowerCase() ? presentation.email : form.get("email"),
          password: form.get("password"),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (data.confirmationRequired) {
        setMessage(
          "Revisa tu correo para confirmar la cuenta. Si ya tienes una cuenta, inicia sesión.",
        );
      } else {
        router.push("/favoritos");
        router.refresh();
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "No se pudo conectar.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel auth-card">
      <span className="auth-icon">
        <UserRound size={20} />
      </span>
      <h1 className="!text-3xl">
        {signup ? "Crea tu cuenta" : "Bienvenido de nuevo"}
      </h1>
      <p className="muted mb-6">
        {signup
          ? "Crea tu primera cuenta con un correo que puedas confirmar."
          : "Accede con tu correo o elige Crear cuenta para registrarte."}
      </p>
      <div className="auth-tabs" aria-label="Tipo de acceso">
        <Button
          type="button"
          variant={signup ? "outline" : "default"}
          disabled={busy}
          aria-pressed={!signup}
          onClick={() => {
            setSignup(false);
            setMessage("");
          }}
        >
          Acceder
        </Button>
        <Button
          type="button"
          variant={signup ? "default" : "outline"}
          disabled={busy}
          aria-pressed={signup}
          onClick={() => {
            setSignup(true);
            setMessage("");
          }}
        >
          Crear cuenta
        </Button>
      </div>
      {!configured && (
        <p className="notice mb-5">
          Las cuentas no están disponibles en este momento. Puedes consultar rutas y guardar favoritos en este navegador sin iniciar sesión.
        </p>
      )}
      <form id="auth-form" key={signup ? "signup" : "login"} onSubmit={submit}>
        <div className="field">
          <label htmlFor="email">{!signup && presentation?.username ? "Usuario o correo electrónico" : "Correo electrónico"}</label>
          <input
            id="email"
            name="email"
            type={!signup && presentation?.username ? "text" : "email"}
            autoComplete={signup ? "email" : "username"}
            defaultValue={signup ? "" : (presentation?.username ?? presentation?.email ?? "")}
            required
            maxLength={254}
          />
        </div>
        <div className="field">
          <label htmlFor="password">Contraseña</label>
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete={signup ? "new-password" : "current-password"}
            defaultValue={signup ? "" : (presentation?.password ?? "")}
            minLength={8}
            maxLength={128}
            required
          />
          <button type="button" className="password-toggle" aria-pressed={showPassword} onClick={() => setShowPassword((value) => !value)}>{showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}</button>
        </div>
        <Button disabled={busy || !configured} className="w-full">
          {busy ? "Procesando…" : signup ? "Crear cuenta" : "Iniciar sesión"}
        </Button>
      </form>
      <p role="status" className="mt-4 text-sm">
        {message}
      </p>
      <button
        type="button"
        className="resend-link underline block"
        disabled={busy || !configured}
        onClick={async () => {
          const form = document.getElementById("auth-form") as HTMLFormElement;
          const email = String(new FormData(form).get("email") ?? "");
          if (!email) {
            setMessage(
              "Escribe tu correo para reenviar el enlace de confirmación.",
            );
            return;
          }
          setBusy(true);
          try {
            const response = await fetch("/api/auth", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "resend", email }),
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error);
            setMessage(
              "Si la cuenta requiere confirmación, recibirás un nuevo enlace en tu correo.",
            );
          } catch (error) {
            setMessage(
              error instanceof Error
                ? error.message
                : "No se pudo reenviar el enlace.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        Reenviar correo de confirmación
      </button>
      <button
        type="button"
        className="switch-auth text-teal-800 underline"
        disabled={busy}
        onClick={() => {
          setSignup(!signup);
          setMessage("");
        }}
      >
        {signup ? "Ya tengo una cuenta" : "Crear una cuenta"}
      </button>
    </section>
  );
}
