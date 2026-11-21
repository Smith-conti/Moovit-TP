"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Network } from "@/domain/entities/network";
import { Button } from "@/components/ui/button";
type Entry = { stop_id: string; minutes: string };
export function SequenceEditor({ network }: { network: Network }) {
  const [routeId, setRouteId] = useState(""),
    [entries, setEntries] = useState<Entry[]>([]),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const router = useRouter();
  function selectRoute(id: string) {
    setRouteId(id);
    setMessage("");
    setEntries(
      network.routeStops
        .filter((s) => s.route_id === id)
        .sort((a, b) => a.sequence - b.sequence)
        .map((s) => ({
          stop_id: s.stop_id,
          minutes: String(s.elapsed_seconds / 60),
        })),
    );
  }
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/sequences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          routeId,
          stops: entries.map((s) => ({
            stop_id: s.stop_id,
            elapsed_seconds: Math.round(Number(s.minutes) * 60),
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setMessage("Secuencia guardada.");
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "No se pudo guardar.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel mt-6">
      <h2>Secuencia de paradas</h2>
      <p className="muted mb-5">
        Ordena las paradas desde el origen hasta el destino. El tiempo es
        acumulado desde la salida: la primera parada comienza en 0 minutos.
      </p>
      <label htmlFor="sequence-route">Recorrido a editar</label>
      <select
        id="sequence-route"
        value={routeId}
        disabled={busy}
        onChange={(e) => selectRoute(e.target.value)}
      >
        <option value="">Seleccionar recorrido</option>
        {network.routes.map((r) => (
          <option key={r.id} value={r.id}>
            {r.name}
          </option>
        ))}
      </select>
      {routeId && (
        <form onSubmit={save}>
          <ol className="mt-5 space-y-4">
            {entries.map((entry, i) => (
              <li key={i} className="sequence-row">
                <div>
                  <label htmlFor={`stop-${i}`}>Parada {i + 1}</label>
                  <select
                    id={`stop-${i}`}
                    value={entry.stop_id}
                    required
                    disabled={busy}
                    onChange={(e) =>
                      setEntries(
                        entries.map((s, j) =>
                          j === i ? { ...s, stop_id: e.target.value } : s,
                        ),
                      )
                    }
                  >
                    <option value="">Seleccionar parada</option>
                    {network.stops.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor={`minutes-${i}`}>Minutos acumulados</label>
                  <input
                    id={`minutes-${i}`}
                    type="number"
                    min={0}
                    max={360}
                    step={1 / 60}
                    required
                    disabled={busy}
                    value={entry.minutes}
                    onChange={(e) =>
                      setEntries(
                        entries.map((s, j) =>
                          j === i ? { ...s, minutes: e.target.value } : s,
                        ),
                      )
                    }
                  />
                </div>
                <div className="flex gap-2 flex-wrap">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy || i === 0}
                    aria-label={`Subir parada ${i + 1}`}
                    onClick={() => {
                      const copy = [...entries];
                      [copy[i - 1], copy[i]] = [copy[i], copy[i - 1]];
                      setEntries(copy);
                    }}
                  >
                    Subir
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy || i === entries.length - 1}
                    aria-label={`Bajar parada ${i + 1}`}
                    onClick={() => {
                      const copy = [...entries];
                      [copy[i + 1], copy[i]] = [copy[i], copy[i + 1]];
                      setEntries(copy);
                    }}
                  >
                    Bajar
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    aria-label={`Quitar parada ${i + 1}`}
                    onClick={() =>
                      setEntries(entries.filter((_, j) => j !== i))
                    }
                  >
                    Quitar
                  </Button>
                </div>
              </li>
            ))}
          </ol>
          <div className="flex gap-3 mt-6 flex-wrap">
            <Button
              type="button"
              variant="outline"
              disabled={busy || entries.length >= 50}
              onClick={() =>
                setEntries([
                  ...entries,
                  {
                    stop_id: "",
                    minutes: String((Number(entries.at(-1)?.minutes) || 0) + 6),
                  },
                ])
              }
            >
              Añadir parada
            </Button>
            <Button disabled={busy || entries.length < 2}>
              {busy ? "Guardando…" : "Guardar secuencia completa"}
            </Button>
          </div>
          <p className="muted text-sm mt-4">
            Al cambiar el orden, ajusta los tiempos para que sean crecientes. Se
            guarda toda la secuencia o se conserva la anterior.
          </p>
        </form>
      )}
      <p role="status" className="mt-4">
        {message}
      </p>
    </section>
  );
}
