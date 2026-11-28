"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import type { Network } from "@/domain/entities/network";
import { Button } from "@/components/ui/button";

const key = "cusco-conecta:reference-favorites:v1";
const event = "cusco-reference-favorites";
const subscribe = (changed: () => void) => {
  window.addEventListener("storage", changed);
  window.addEventListener(event, changed);
  return () => { window.removeEventListener("storage", changed); window.removeEventListener(event, changed); };
};
const snapshot = () => { try { return localStorage.getItem(key) ?? "[]"; } catch { return "[]"; } };
const serverSnapshot = () => "[]";
function parse(value: string): string[] {
  try { const ids: unknown = JSON.parse(value); return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === "string") : []; } catch { return []; }
}
export const isReferenceId = (id: string) => /^(60000000|70000000)-/.test(id);
export function LocalFavoriteButton({ targetId }: { targetId: string }) {
  const [error, setError] = useState("");
  const ids = parse(useSyncExternalStore(subscribe, snapshot, serverSnapshot));
  const active = ids.includes(targetId);
  return <div className="mt-4"><Button variant="outline" aria-pressed={active} onClick={() => {
    setError("");
    const current = parse(snapshot());
    try { localStorage.setItem(key, JSON.stringify(current.includes(targetId) ? current.filter((id) => id !== targetId) : [...new Set([...current, targetId])])); window.dispatchEvent(new Event(event)); }
    catch { setError("No se pudo guardar. Revisa el permiso de almacenamiento de este navegador."); }
  }}>{active ? "Quitar favorito" : "Guardar favorito"}</Button><p className="muted text-sm">{active ? "Guardado en este navegador." : "Se guarda en este navegador."}</p>{error && <p className="error text-sm mt-2" role="alert">{error}</p>}</div>;
}
export function LocalFavorites({ network }: { network: Network }) {
  const ids = parse(useSyncExternalStore(subscribe, snapshot, serverSnapshot));
  const lines = network.lines.filter((line) => ids.includes(line.id));
  const stops = network.stops.filter((stop) => ids.includes(stop.id));
  return <section className="panel mt-6" aria-label="Favoritos de este navegador"><h2>Favoritos de este navegador</h2><p className="muted mt-3">Las líneas y paradas del catálogo público se guardan aquí sin requerir una cuenta.</p>
    {lines.length + stops.length === 0 && <p className="mt-3">Aún no guardaste líneas ni paradas. Explora <Link className="underline" href="/lineas">Líneas</Link> o <Link className="underline" href="/paradas">Paradas</Link>.</p>}
    <ul>{[...lines, ...stops].map((item) => <li key={item.id} className="mt-4"><Link className="underline" href={item.id.startsWith("60000000") ? `/lineas/${item.id}` : `/paradas?q=${encodeURIComponent(item.name)}`}>{item.name}</Link><LocalFavoriteButton targetId={item.id} /></li>)}</ul>
  </section>;
}
