import type { Metadata } from "next";
import Link from "next/link";
import { BusFront, MapPin, UserRound, FlaskConical } from "lucide-react";
import { Navigation } from "@/components/layout/navigation";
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
    <html lang="es" data-scroll-behavior="smooth">
      <body>
        <a className="skip-link" href="#main-content">
          Ir al contenido
        </a>
        <header className="header">
          <div className="header-inner">
            <Link className="brand" href="/">
              <span className="brand-icon">
                <BusFront size={23} />
              </span>
              <span>
                Cusco<span className="brand-light">Conecta</span>
                <small>LA CIUDAD, A TU ALCANCE</small>
              </span>
            </Link>
            <Navigation />
            <div className="header-tools">
              <span className="city-pill">
                <MapPin size={14} />
                Cusco, Perú
              </span>
              <Link className="account-link" href="/favoritos">
                <UserRound size={18} />
                <span>Mi cuenta</span>
              </Link>
            </div>
          </div>
        </header>
        <div className="demo-banner">
          <div>
            <FlaskConical size={14} />
            <strong>Modo prototipo</strong>
            <span className="banner-divider" />
            <span>
              Lugares reales de Cusco. Servicios y horarios simulados.
            </span>
          </div>
        </div>
        <div id="main-content" tabIndex={-1}>
          {children}
        </div>
        <footer>
          <div className="footer-brand">
            <BusFront size={20} />
            <strong>Cusco Conecta</strong>
            <span>Una forma más simple de conectar con tu ciudad.</span>
          </div>
          <div className="footer-meta">
            <span>
              <MapPin size={13} />
              Cusco, Perú · America/Lima
            </span>
            <span>Prototipo independiente · Sin operadores verificados</span>
          </div>
        </footer>
        <Navigation mobile />
      </body>
    </html>
  );
}
