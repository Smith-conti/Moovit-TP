"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { TileLayer, useMap } from "react-leaflet";

const providers = [
  { name: "OpenStreetMap", url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' },
  { name: "OSM France", url: "https://a.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png", maxZoom: 20,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors · <a href="https://www.openstreetmap.fr/">OSM France</a>' },
];

function TileSource({ provider, failed }: { provider: typeof providers[number]; failed: () => void }) {
  const map = useMap();
  const [loading, setLoading] = useState(true);
  const lastLoading = useRef(true);
  const started = useRef(0);
  useEffect(() => {
    let active = true;
    started.current = Date.now();
    function check() {
      if (!active) return;
      const tiles = [...map.getContainer().querySelectorAll<HTMLImageElement>(".leaflet-tile")];
      const complete = tiles.length > 0 && tiles.every((tile) => tile.complete && tile.naturalWidth > 0);
      if (!complete && !lastLoading.current) started.current = Date.now();
      if (lastLoading.current !== !complete) { lastLoading.current = !complete; setLoading(!complete); }
      if (!complete && Date.now() - started.current >= 8000) { active = false; failed(); }
    }
    // Inspect actual images as well as events: cached tiles can finish before
    // React attaches Leaflet's load listeners. Never leave a permanent spinner.
    const timer = window.setInterval(check, 250);
    const loadingStarted = () => { started.current = Date.now(); };
    map.on("movestart zoomstart", loadingStarted);
    check();
    return () => { active = false; clearInterval(timer); map.off("movestart zoomstart", loadingStarted); };
  }, [map, failed]);
  return <>
    <TileLayer url={provider.url} attribution={`${provider.attribution} · <a href="https://www.openstreetmap.org/fixthemap">Corregir mapa</a>`}
      maxZoom={provider.maxZoom} eventHandlers={{ tileerror: failed }} />
    {loading && <div className="map-tile-notice" role="status">Cargando cartografía{provider.name === "OSM France" ? " alternativa" : ""}…</div>}
  </>;
}

export function MapTiles() {
  const [providerIndex, setProviderIndex] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [unavailable, setUnavailable] = useState(false);
  const advanced = useRef(false);
  const failed = useCallback(() => {
    if (advanced.current) return;
    advanced.current = true;
    if (providerIndex + 1 < providers.length) setProviderIndex(providerIndex + 1);
    else setUnavailable(true);
  }, [providerIndex]);
  useEffect(() => { advanced.current = false; }, [providerIndex, attempt]);
  return <>
    {!unavailable && <TileSource key={`${providerIndex}:${attempt}`} provider={providers[providerIndex]} failed={failed} />}
    {unavailable && <div className="map-tile-notice" role="alert"><span>No se pudo cargar la cartografía. Revisa tu conexión. El itinerario y el trazado siguen disponibles.</span><button type="button" onClick={() => {
      advanced.current = false; setUnavailable(false); setProviderIndex(0); setAttempt((value) => value + 1);
    }}>Reintentar mapa</button></div>}
  </>;
}
