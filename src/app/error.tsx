"use client";
import { Button } from "@/components/ui/button";
import { CircleAlert } from "lucide-react";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main>
      <section className="panel empty-state">
        <span className="empty-state-icon">
          <CircleAlert size={34} strokeWidth={1.4} />
        </span>
        <h1>No pudimos cargar esta sección</h1>
        <p className="muted mb-6">
          Comprueba tu conexión e intenta de nuevo. También puedes volver al inicio y consultar otra sección.
        </p>
        <Button onClick={reset}>Reintentar</Button>
      </section>
    </main>
  );
}
