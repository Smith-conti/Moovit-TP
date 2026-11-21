import Link from "next/link";
import { MapPinned } from "lucide-react";
export default function NotFound() {
  return (
    <main>
      <section className="panel empty-state">
        <span className="empty-state-icon">
          <MapPinned size={36} strokeWidth={1.4} />
        </span>
        <p className="eyebrow">FUERA DE LA RUTA</p>
        <h1>404</h1>
        <h2>No encontramos esta página</h2>
        <p className="muted">
          Puede que la dirección haya cambiado o que esta sección no esté
          disponible para tu cuenta.
        </p>
        <Link className="ui-button button-primary mt-6" href="/direcciones">
          Volver a Direcciones
        </Link>
      </section>
    </main>
  );
}
