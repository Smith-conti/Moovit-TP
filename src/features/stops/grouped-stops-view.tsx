"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import type { Network } from "@/domain/entities/network";
import type { StopMapPosition } from "@/domain/entities/stop-map-position";
import { distanceMeters, type ServiceSnapshot } from "@/domain/services/transit";
import { stopOptions } from "@/domain/services/stop-options";
import { MapPanel } from "@/components/maps/map-panel";
import { Button } from "@/components/ui/button";
import { FavoriteButton } from "@/features/favorites/favorite-button";
import { useServiceFeed } from "@/features/service/use-service-feed";
import { ServiceAlertPanel } from "@/features/service/alert-center";
import { StopBoard } from "./stop-board";
import { PageHeading } from "@/components/layout/page-heading";
import { MapPin, LocateFixed, Search } from "lucide-react";

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es").trim();
export function StopsView({ network, mapPositions, savedIds, initial, initialError, initialSearch = "" }: {
  network: Network; mapPositions: StopMapPosition[]; savedIds: string[]; initial: ServiceSnapshot; initialError?: string; initialSearch?: string;
}) {
  const catalog = useMemo(() => stopOptions(network), [network]);
  const initialGroup = catalog.find((group) => normalize(group.name).includes(normalize(initialSearch))) ?? catalog.find((group) => group.stopIds.some((id) => network.stops.find((stop) => stop.id === id)?.name === initialSearch));
  const [query, setQuery] = useState(initialSearch.includes(" · ") && initialGroup ? initialGroup.name : initialSearch);
  const [selectedId, setSelectedId] = useState(initialGroup?.id ?? "");
  const [positionId, setPositionId] = useState("");
  const [focusRevision, setFocusRevision] = useState(0);
  const [point, setPoint] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState("");
  const [radius, setRadius] = useState(1500);
  const feed = useServiceFeed(initial, initialError);
  const { error } = feed;
  const positionsByStop = useMemo(() => {
    const index = new Map<string, StopMapPosition[]>();
    for (const position of mapPositions) index.set(position.stopId, [...(index.get(position.stopId) ?? []), position]);
    return index;
  }, [mapPositions]);
  const groups = useMemo(() => catalog.map((group) => {
    const positions = group.stopIds.flatMap((id) => positionsByStop.get(id) ?? []);
    const distance = point ? Math.min(...positions.map((position) => distanceMeters(position, point))) : Infinity;
    return { ...group, positions, distance };
  }), [catalog, positionsByStop, point]);
  const visible = useMemo(() => groups.filter((group) => (!point || group.distance <= radius) && normalize(group.name).includes(normalize(query)))
    .sort((a, b) => point ? a.distance - b.distance : a.name.localeCompare(b.name, "es")), [groups, point, radius, query]);
  const selected = visible.find((group) => group.id === selectedId);
  const position = selected?.positions.find((position) => position.id === positionId);
  const selectedStopIds = position ? [position.stopId] : [...(selected?.stopIds ?? [])];
  const selectedRoutes = network.routes.filter((route) => (!position?.routeId || route.id === position.routeId) && network.routeStops.some((stop) => stop.route_id === route.id && selectedStopIds.includes(stop.stop_id)));
  const selectedLines = network.lines.filter((line) => selectedRoutes.some((route) => route.line_id === line.id));
  const mapNetwork = useMemo((): Network => {
    const positions = position ? [position] : selected?.positions ?? [];
    return { ...network, lines: network.lines.filter((line) => positions.some((point) => network.routes.some((route) => route.id === point.routeId && route.line_id === line.id))),
      stops: positions.map((point) => ({ id: point.id, publicName: selected?.name, name: `${selected?.name ?? "Paradero"}${point.routeId ? ` · ${network.routes.find((route) => route.id === point.routeId)?.name ?? "Recorrido"}` : ""}`, latitude: point.latitude, longitude: point.longitude, coordinateMeaning: "Ubicación referencial; embarque por confirmar", mapSourceUrl: point.sourceUrl })) };
  }, [network, selected, position]);
  function selectGroup(id: string) { setSelectedId(id); setPositionId(""); setFocusRevision((value) => value + 1); }
  function selectPosition(id: string) { setPositionId(id); setFocusRevision((value) => value + 1); }
  function locate() {
    setGeoError("");
    if (!navigator.geolocation) { setGeoError("Este navegador no permite consultar ubicación. Busca por nombre."); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition((result) => {
      const location = { latitude: result.coords.latitude, longitude: result.coords.longitude };
      setPoint(location);
      const nearest = catalog.map((group) => ({ id: group.id, distance: Math.min(...group.stopIds.flatMap((id) => positionsByStop.get(id) ?? []).map((position) => distanceMeters(position, location))) })).sort((a, b) => a.distance - b.distance)[0];
      if (nearest && nearest.distance <= radius) selectGroup(nearest.id);
      setLocating(false);
    }, () => { setGeoError("No se pudo obtener tu ubicación. Revisa el permiso o busca por nombre."); setLocating(false); }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 });
  }
  return <main>
    <PageHeading title="Paradas y lugares de Cusco" description="Cada nombre aparece una sola vez. Selecciona un paradero para ver sus ubicaciones por línea y sentido; los puntos del mapa son referenciales y requieren confirmar el embarque." icon="map">
      <span className="metric-pill"><MapPin size={18} /><strong>{catalog.length}</strong> nombres de paraderos</span>
    </PageHeading>
    <a className="map-jump" href="#stops-map">Ver ubicaciones en el mapa ↓</a>
    <div className="workspace stops-workspace">
      <section className="panel">
        <div className="panel-heading"><span><MapPin size={19} /></span><div><h2>Encuentra tu parada</h2><small>Selecciona un nombre para ver sus puntos</small></div></div>
        <label htmlFor="stop-search">Buscar parada</label>
        <div className="search-box"><Search size={17} aria-hidden="true" /><input id="stop-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Busca por nombre" /></div>
        <div className="flex flex-wrap gap-3 mt-4"><Button variant="outline" disabled={locating} onClick={locate}><LocateFixed size={15} />{locating ? "Consultando…" : "Usar mi ubicación"}</Button>{point && <Button variant="outline" onClick={() => setPoint(null)}>Mostrar todas</Button>}</div>
        <p className="muted text-sm mt-3">La ubicación se utiliza solo en este dispositivo. Las distancias se estiman hasta los puntos referenciales, no son rutas a pie.</p>
        {geoError && <p className="error" role="alert">{geoError}</p>}
        {point && <div className="mt-4"><label htmlFor="near-radius">Radio de búsqueda</label><select id="near-radius" value={radius} onChange={(event) => setRadius(Number(event.target.value))}><option value={500}>500 metros</option><option value={1500}>1,5 km</option><option value={3000}>3 km</option></select></div>}
        <p className="muted text-sm mt-3" role="status">{visible.length} nombres de paraderos encontrados.</p>
        <ul className="stop-list mt-5" aria-label="Resultados de paradas">{visible.map((group) => <li key={group.id}><button className={`stop-choice ${selected?.id === group.id ? "selected" : ""}`} aria-label={group.name} aria-pressed={selected?.id === group.id} onClick={() => selectGroup(group.id)}>{group.name}{point && <span className="block text-sm muted">Aproximadamente {Math.round(group.distance)} m</span>}</button></li>)}</ul>
        {visible.length === 0 && <p className="notice mt-4">No hay paraderos en esta búsqueda. Amplía el radio o busca otro nombre.</p>}
      </section>
      <MapPanel id="stops-map" network={mapNetwork} selectedStopId={position?.id} focusRevision={focusRevision} onSelectStop={selectPosition}
        mapHint={selected ? "Se muestran solo los puntos del paradero seleccionado. Cada línea y sentido puede tener un punto distinto. Ubicaciones referenciales; confirma el embarque." : "Selecciona un paradero de la lista para ver sus ubicaciones en el mapa."} />
    </div>
    {selected && <section className="panel mt-6" aria-label="Detalle de parada">
      <div className="flex justify-between items-start gap-4 flex-wrap"><div><h2>{selected.name}</h2><p className="muted mt-3">{selected.positions.length} puntos referenciales por línea y sentido.</p><p className="muted text-sm">Sin coordenadas de embarque verificadas</p></div><FavoriteButton key={position?.stopId ?? selected.id} kind="stop" targetId={position?.stopId ?? selected.id} saved={savedIds.includes(position?.stopId ?? selected.id)} /></div>
      {selected.positions.length > 0 ? <div className="mt-4"><label htmlFor="stop-location">Punto por línea y sentido</label><select id="stop-location" value={position?.id ?? ""} onChange={(event) => selectPosition(event.target.value)}><option value="">Ver todos los puntos de este paradero</option>{selected.positions.map((point) => <option key={point.id} value={point.id}>{network.routes.find((route) => route.id === point.routeId)?.name ?? "Referencia del lugar"}{point.sequence !== undefined ? ` · parada ${point.sequence + 1}` : ""}</option>)}</select>
        {position && <p className="muted mt-3">{position.latitude.toFixed(5)}, {position.longitude.toFixed(5)} · ubicación referencial {position.sourceUrl && <a className="underline" href={position.sourceUrl} target="_blank" rel="noreferrer">Ver fuente del mapa</a>}</p>}
      </div> : <p className="notice mt-4">Todavía no hay una ubicación disponible para este paradero.</p>}
      <p className="mt-4 font-semibold">Líneas de este paradero</p><div className="flex gap-3 flex-wrap mt-3">{selectedLines.map((line) => <Link key={line.id} href={`/lineas/${line.id}`} className="line-code" style={{ background: line.color }}>{line.code} · {line.name}</Link>)}</div>
      {error && <p className="notice" role="status">{error}</p>}
      <StopBoard network={network} stopId={position?.stopId ?? selected.id} stopIds={selectedStopIds} routeId={position?.routeId} arrivals={error ? [] : feed.snapshot.arrivals} now={feed.now} />
    </section>}
    <ServiceAlertPanel network={network} feed={feed} lineIds={selectedLines.map((line) => line.id)} stopIds={selectedStopIds} />
  </main>;
}
