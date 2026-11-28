"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import type { Network } from "@/domain/entities/network";
import { Button } from "@/components/ui/button";
import { BusFront, Heart, MapPin, Plus } from "lucide-react";
import { SavedFavoriteCard } from "./saved-favorite-card";
import { stopDisplayName } from "@/domain/services/stop-options";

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
export function LocalFavoriteButton({ targetId, compact = false }: { targetId: string; compact?: boolean }) {
  const [error, setError] = useState("");
  const ids = parse(useSyncExternalStore(subscribe, snapshot, serverSnapshot));
  const active = ids.includes(targetId);
  return <div className="mt-4"><Button variant="outline" aria-pressed={active} onClick={() => {
    setError("");
    const current = parse(snapshot());
    try { localStorage.setItem(key, JSON.stringify(current.includes(targetId) ? current.filter((id) => id !== targetId) : [...new Set([...current, targetId])])); window.dispatchEvent(new Event(event)); }
    catch { setError("No se pudo guardar. Revisa el permiso de almacenamiento de este navegador."); }
  }}>{active ? "Quitar favorito" : "Guardar favorito"}</Button>{!compact && <p className="muted text-sm">{active ? "Guardado en este navegador." : "Se guarda en este navegador."}</p>}{error && <p className="error text-sm mt-2" role="alert">{error}</p>}</div>;
}
export function LocalFavorites({ network }: { network: Network }) {
  const ids = parse(useSyncExternalStore(subscribe, snapshot, serverSnapshot));
  const lines = network.lines.filter((line) => ids.includes(line.id));
  const stops = network.stops.filter((stop) => ids.includes(stop.id));
  const [filter, setFilter] = useState<"all" | "lines" | "stops">("all");
  const total = lines.length + stops.length;
  return <section className="favorites-collection" aria-label="Favoritos de este navegador">
    <div className="favorites-collection-heading"><div><h2>Guardados en este dispositivo</h2><p>Disponibles en este navegador, sin iniciar sesión.</p></div><span className="favorites-count"><Heart size={16} aria-hidden="true" />{total} guardados</span></div>
    {total === 0 ? <div className="favorites-empty"><span className="favorites-empty-icon"><Heart size={32} aria-hidden="true" /></span><h3>Aún no guardaste favoritos</h3><p>Guarda tus líneas y paraderos para encontrarlos aquí.</p><div className="favorites-empty-actions"><Link href="/lineas"><BusFront size={18} aria-hidden="true" />Explorar líneas</Link><Link href="/paradas"><MapPin size={18} aria-hidden="true" />Buscar paraderos</Link></div></div> : <>
      <div className="favorites-toolbar"><div className="favorites-filters" role="group" aria-label="Filtrar favoritos">{([{ key: "all", label: "Todos", count: total }, { key: "lines", label: "Líneas", count: lines.length }, { key: "stops", label: "Paraderos", count: stops.length }] as const).map((item) => <button key={item.key} type="button" aria-pressed={filter === item.key} onClick={() => setFilter(item.key)}>{item.label}<span>{item.count}</span></button>)}</div><Link className="favorites-add" href="/lineas"><Plus size={16} aria-hidden="true" />Añadir favoritos</Link></div>
      <div className="favorites-saved-grid">{filter !== "stops" && lines.map((line) => <SavedFavoriteCard key={line.id} kind="line" name={line.name} href={`/lineas/${line.id}`} code={line.code} color={line.color}><LocalFavoriteButton targetId={line.id} compact /></SavedFavoriteCard>)}{filter !== "lines" && stops.map((stop) => <SavedFavoriteCard key={stop.id} kind="stop" name={stopDisplayName(stop)} href={`/paradas?q=${encodeURIComponent(stopDisplayName(stop))}`}><LocalFavoriteButton targetId={stop.id} compact /></SavedFavoriteCard>)}</div>
      {((filter === "lines" && lines.length === 0) || (filter === "stops" && stops.length === 0)) && <p className="favorites-filter-empty" role="status">{filter === "lines" ? "No tienes líneas guardadas." : "No tienes paraderos guardados."} <Link href={filter === "lines" ? "/lineas" : "/paradas"}>Explorar {filter === "lines" ? "líneas" : "paraderos"}</Link></p>}
    </>}
  </section>;
}
