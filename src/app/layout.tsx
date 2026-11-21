import type { Metadata } from "next";
import Link from "next/link";
import { BusFront } from "lucide-react";
import "./globals.css";
export const metadata: Metadata = {
  title: "Cusco Conecta | Tu ciudad, más cerca",
  description:
    "Explora lugares de Cusco y planifica viajes sobre una red de transporte de prueba.",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>
        <header className="header">
          <Link className="brand" href="/">
            <span className="brand-icon">
              <BusFront size={23} />
            </span>
            Cusco<span className="font-normal">Conecta</span>
          </Link>
          <nav aria-label="Navegación principal">
            <Link href="/direcciones">Direcciones</Link>
            <Link href="/paradas">Paradas</Link>
            <Link href="/lineas">Líneas</Link>
            <Link href="/favoritos">Favoritos</Link>
          </nav>
          <Link className="city" href="/favoritos">
            Mi cuenta
          </Link>
        </header>
        <div className="demo-banner">
          PROTOTIPO · Lugares de Cusco; servicios y horarios simulados, sin
          operadores verificados.
        </div>
        {children}
        <footer>
          Cusco Conecta · Prototipo independiente{" "}
          <span>
            Horarios diarios · America/Lima · Datos identificados según su
            fuente
          </span>
        </footer>
      </body>
    </html>
  );
}
