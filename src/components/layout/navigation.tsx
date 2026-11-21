"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Route, MapPin, BusFront, Heart } from "lucide-react";
const items = [
  { href: "/direcciones", label: "Direcciones", icon: Route },
  { href: "/paradas", label: "Paradas", icon: MapPin },
  { href: "/lineas", label: "Líneas", icon: BusFront },
  { href: "/favoritos", label: "Favoritos", icon: Heart },
];
export function Navigation({ mobile = false }: { mobile?: boolean }) {
  const path = usePathname();
  return (
    <nav
      className={mobile ? "mobile-nav" : "primary-nav"}
      aria-label={mobile ? "Navegación móvil" : "Navegación principal"}
    >
      {items.map((item) => {
        const active =
          path.startsWith(item.href) ||
          (item.href === "/direcciones" && path === "/");
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={active ? "nav-item active" : "nav-item"}
          >
            <Icon size={18} aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
