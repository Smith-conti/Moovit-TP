"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
const subscribe = (changed: () => void) => {
  const media = window.matchMedia("(display-mode: standalone)");
  media.addEventListener("change", changed);
  window.addEventListener("appinstalled", changed);
  return () => { media.removeEventListener("change", changed); window.removeEventListener("appinstalled", changed); };
};
const snapshot = () => {
  const installed = window.matchMedia("(display-mode: standalone)").matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return `${installed}:${ios}:${window.isSecureContext}`;
};

export function PwaInstall() {
  const environment = useSyncExternalStore(subscribe, snapshot, () => "");
  const [installed, ios, secure] = environment.split(":").map((value) => value === "true");
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [didInstall, setDidInstall] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const beforeInstall = (event: Event) => { event.preventDefault(); setPrompt(event as InstallPromptEvent); };
    const onInstalled = () => { setPrompt(null); setDidInstall(true); dialog.current?.close(); };
    window.addEventListener("beforeinstallprompt", beforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    if (window.isSecureContext && "serviceWorker" in navigator &&
      (process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_ENABLE_PWA === "1")) {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch((error) => {
        console.error("No se pudo registrar el modo sin conexión", error);
      });
    }
    return () => { window.removeEventListener("beforeinstallprompt", beforeInstall); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  if (!environment || installed || didInstall) return null;
  return <div className="pwa-install">
    <button className="pwa-install-trigger" type="button" onClick={() => { setMessage(""); dialog.current?.showModal(); }}><Download size={17} aria-hidden="true" />Instalar aplicación</button>
    <dialog ref={dialog} className="pwa-install-dialog" aria-labelledby="pwa-install-title">
      <h2 id="pwa-install-title">Instalar Cusco Conecta</h2>
      {!secure ? <p>Abre la aplicación desde una dirección HTTPS para poder instalarla en este dispositivo.</p>
        : ios ? <p>Abre esta página en Safari, pulsa Compartir y elige «Añadir a pantalla de inicio». Si aparece la opción, activa «Abrir como app».</p>
        : prompt ? <p>Abre Cusco Conecta desde tus aplicaciones, en una ventana independiente.</p>
        : <p>Abre el menú del navegador y busca «Instalar aplicación» o «Añadir a pantalla de inicio». Si no aparece, prueba con Chrome o Edge.</p>}
      <p className="muted text-sm">Necesitas internet para buscar rutas y cargar el mapa. Los avisos del viaje requieren mantener la aplicación abierta.</p>
      {secure && prompt && <Button disabled={busy} onClick={async () => {
        const pending = prompt;
        setBusy(true);
        try {
          await pending.prompt();
          const choice = await pending.userChoice;
          if (choice.outcome === "accepted") { setDidInstall(true); dialog.current?.close(); }
          else setMessage("Instalación cancelada. Puedes volver a intentarlo desde el menú del navegador.");
        } catch { setMessage("No se pudo abrir la instalación. Usa el menú del navegador."); }
        finally { setPrompt(null); setBusy(false); }
      }}>{busy ? "Abriendo instalación…" : "Instalar ahora"}</Button>}
      <p role="status">{message}</p>
      <Button variant="outline" disabled={busy} onClick={() => dialog.current?.close()}>Cerrar</Button>
    </dialog>
  </div>;
}
