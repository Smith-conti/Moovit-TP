"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronDown, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
export function AccountMenu() {
  const pathname = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => { menu.current?.removeAttribute("open"); }, [pathname]);
  return <details ref={menu} className="account-menu" onKeyDown={(event) => {
    if (event.key === "Escape") { menu.current?.removeAttribute("open"); menu.current?.querySelector("summary")?.focus(); }
  }}>
    <summary className="account-link" aria-label="Mi cuenta"><UserRound size={18} aria-hidden="true" /><span>Mi cuenta</span><ChevronDown size={14} aria-hidden="true" /></summary>
    <div className="account-dropdown"><Link href="/favoritos" onClick={() => menu.current?.removeAttribute("open")}>Mis favoritos y cuenta</Link><LogoutButton /></div>
  </details>;
}
export function LogoutButton() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const router = useRouter();
  return (
    <div>
      <Button
        variant="outline"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            const response = await fetch("/api/auth", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "logout" }),
            });
            if (!response.ok) throw new Error();
            router.replace("/login");
            router.refresh();
          } catch {
            setError("No se pudo cerrar la sesión.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Cerrando…" : "Cerrar sesión"}
      </Button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
