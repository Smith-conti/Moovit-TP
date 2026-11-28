import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { BusFront, MapPin, UserRound } from "lucide-react";
import { PwaInstall } from "@/components/layout/pwa-install";
import { Navigation } from "@/components/layout/navigation";
import "./globals.css";
export const metadata: Metadata = {
  applicationName: "Cusco Conecta",
  appleWebApp: { capable: true, title: "Cusco Conecta", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
  title: "Cusco Conecta | Tu ciudad, más cerca",
  description:
    "Consulta diez líneas de Cusco, sus recorridos completos y viajes con tiempos estimados.",
};
export const viewport: Viewport = { themeColor: "#123f34" };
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
              </span>
            </Link>
            <Navigation />
            <div className="header-tools">
              <span className="city-pill">
                <MapPin size={14} />
                Cusco, Perú
              </span>
              <Link className="account-link" href="/favoritos" aria-label="Mi cuenta y favoritos">
                <UserRound size={18} />
                <span>Mi cuenta</span>
              </Link>
            </div>
          </div>
        </header>
        <div id="main-content" tabIndex={-1}>
          {children}
        </div>
        <footer>
          <PwaInstall />
          <div className="footer-brand">
            <BusFront size={20} />
            <strong>Cusco Conecta</strong>
          </div>
          <div className="footer-meta">
            <span>
              <MapPin size={13} />
              Cusco, Perú · America/Lima
            </span>
            <span>Aplicación independiente · Fuentes públicas de transporte</span>
          </div>
        </footer>
        <Navigation mobile />
      </body>
    </html>
  );
}
