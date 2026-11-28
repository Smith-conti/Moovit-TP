import Link from "next/link";
import { ArrowUpRight, BusFront, MapPin } from "lucide-react";
import type { ReactNode } from "react";

export function SavedFavoriteCard({ kind, name, href, code, color, children }: {
  kind: "line" | "stop";
  name: string;
  href: string;
  code?: string;
  color?: string;
  children: ReactNode;
}) {
  const Icon = kind === "line" ? BusFront : MapPin;
  return <article className="saved-favorite-card" style={{ borderTopColor: color ?? "#789766" }}>
    <div className="saved-favorite-top"><span className="saved-favorite-icon" style={{ color: color ?? "#3d684b" }}><Icon size={24} aria-hidden="true" /></span><span className="saved-favorite-type">{kind === "line" ? "Línea" : "Paradero"}{code && <span>{code}</span>}</span></div>
    <h3><Link href={href}>{name}</Link></h3>
    <div className="saved-favorite-actions"><Link className="saved-favorite-open" href={href} aria-label={`Ver ${kind === "line" ? "mapa" : "paradero"} de ${name}`}>{kind === "line" ? "Ver mapa y recorrido" : "Ver paradero y líneas"}<ArrowUpRight size={18} aria-hidden="true" /></Link>{children}</div>
  </article>;
}
