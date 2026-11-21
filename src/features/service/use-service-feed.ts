"use client";
import { useEffect, useState } from "react";
import type { ServiceSnapshot } from "@/domain/services/transit";
export function useServiceFeed(
  initial: ServiceSnapshot,
  initialError?: string,
) {
  const [snapshot, setSnapshot] = useState(initial),
    [error, setError] = useState(initialError ?? ""),
    [now, setNow] = useState(() => new Date(initial.updatedAt));
  useEffect(() => {
    let active = true;
    let controller: AbortController | null = null;
    let inFlight = false;
    async function refresh() {
      if (inFlight) return;
      inFlight = true;
      controller = new AbortController();
      const timeout = setTimeout(() => controller?.abort(), 10000);
      try {
        const response = await fetch("/api/service", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        const data: ServiceSnapshot = await response.json();
        if (active) {
          setSnapshot(data);
          setError("");
        }
      } catch {
        if (active)
          setError(
            "No se pudo actualizar el servicio. Se muestran horarios programados; las llegadas dinámicas no están disponibles.",
          );
      } finally {
        clearTimeout(timeout);
        inFlight = false;
      }
    }
    const poll = setInterval(refresh, 30000),
      clock = setInterval(() => setNow(new Date()), 1000);
    return () => {
      active = false;
      controller?.abort();
      clearInterval(poll);
      clearInterval(clock);
    };
  }, []);
  return { snapshot, error, now };
}
