import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Cusco Conecta",
    short_name: "Cusco Conecta",
    description: "Rutas, paraderos y planificación de viajes en Cusco.",
    lang: "es-PE",
    start_url: "/direcciones",
    scope: "/",
    display: "standalone",
    background_color: "#f4f7f5",
    theme_color: "#123f34",
    prefer_related_applications: false,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
