"use client";
import { Button } from "@/components/ui/button";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1>No pudimos cargar esta sección</h1>
      <p className="muted mb-6">
        Comprueba la conexión y la configuración de Supabase.
      </p>
      <Button onClick={reset}>Reintentar</Button>
    </main>
  );
}
