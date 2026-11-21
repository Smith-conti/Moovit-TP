"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Network } from "@/domain/entities/network";
import { Button } from "@/components/ui/button";
import { adminConfig } from "./config";
import { SequenceEditor } from "./sequence-editor";
type Row = Record<string, string | number | null> & { id: string };
export function AdminPanel({ network }: { network: Network }) {
  const [entity, setEntity] = useState("lines"),
    [rows, setRows] = useState<Row[]>([]),
    [page, setPage] = useState(1),
    [total, setTotal] = useState(0),
    [search, setSearch] = useState(""),
    [editing, setEditing] = useState<Row | null>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [error, setError] = useState("");
  const router = useRouter();
  const load = useCallback(async () => {
    const response = await fetch(
      `/api/admin/${entity}?page=${page}&q=${encodeURIComponent(search)}`,
      { cache: "no-store" },
    );
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data as { data: Row[]; total: number };
  }, [entity, page, search]);
  useEffect(() => {
    let active = true;
    load()
      .then((data) => {
        if (active) {
          setRows(data.data);
          setTotal(data.total);
        }
      })
      .catch((error) => {
        if (active) setError(error.message);
      });
    return () => {
      active = false;
    };
  }, [load]);
  const config = adminConfig[entity];
  async function refresh() {
    const data = await load();
    setRows(data.data);
    setTotal(data.total);
    router.refresh();
  }
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setError("");
    setMessage("");
    const data = new FormData(form);
    const values: Record<string, unknown> = {};
    for (const field of config.fields) {
      const raw = String(data.get(field.key) ?? "");
      values[field.key] =
        field.optional && !raw
          ? null
          : ["number", "direction"].includes(field.type)
            ? Number(raw)
            : field.type === "datetime-local"
              ? `${raw}:00-05:00`
              : raw;
    }
    try {
      const response = await fetch(`/api/admin/${entity}`, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editing ? { id: editing.id } : {}),
          values,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setEditing(null);
      form.reset();
      await refresh();
      setMessage("Cambios guardados.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "No se pudo guardar.");
    } finally {
      setBusy(false);
    }
  }
  async function remove(row: Row) {
    if (
      !window.confirm(
        "¿Eliminar este registro? También pueden eliminarse sus recorridos, horarios y favoritos relacionados. Esta acción no se puede deshacer.",
      )
    )
      return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/${entity}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setEditing(null);
      await refresh();
      setMessage("Registro eliminado.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "No se pudo eliminar.");
    } finally {
      setBusy(false);
    }
  }
  function display(row: Row, key: string, type: string) {
    const value = row[key];
    if (value == null) return "General";
    if (type === "line")
      return (
        network.lines.find((l) => l.id === value)?.name ?? "Línea no disponible"
      );
    if (type === "stop")
      return (
        network.stops.find((s) => s.id === value)?.name ??
        "Parada no disponible"
      );
    if (type === "route")
      return (
        network.routes.find((r) => r.id === value)?.name ??
        "Recorrido no disponible"
      );
    if (type === "direction") return Number(value) === 0 ? "Ida" : "Regreso";
    if (type === "datetime-local")
      return new Intl.DateTimeFormat("es-PE", {
        timeZone: "America/Lima",
        dateStyle: "short",
        timeStyle: "short",
      }).format(new Date(String(value)));
    return String(value);
  }
  return (
    <>
      <section className="panel mt-6">
        <div className="admin-toolbar flex flex-wrap items-end gap-4">
          <div>
            <label htmlFor="entity">Sección</label>
            <select
              id="entity"
              value={entity}
              disabled={busy}
              onChange={(e) => {
                setEntity(e.target.value);
                setPage(1);
                setSearch("");
                setRows([]);
                setEditing(null);
                setMessage("");
                setError("");
              }}
            >
              {Object.entries(adminConfig).map(([key, value]) => (
                <option key={key} value={key}>
                  {value.label}
                </option>
              ))}
            </select>
          </div>
          <form
            className="flex items-end gap-3 flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setSearch(String(new FormData(e.currentTarget).get("q") ?? ""));
              setError("");
            }}
          >
            <div className="flex-1">
              <label htmlFor="admin-search">
                {entity === "schedules"
                  ? "Buscar salida (HH:MM)"
                  : "Buscar por nombre o título"}
              </label>
              <input
                key={entity}
                id="admin-search"
                name="q"
                maxLength={100}
                placeholder={entity === "schedules" ? "08:00" : "Buscar…"}
              />
            </div>
            <Button variant="outline" disabled={busy}>
              Buscar
            </Button>
          </form>
        </div>
        <div className="table-scroll mt-6">
          <table>
            <caption className="sr-only">{config.label}</caption>
            <thead>
              <tr>
                {config.fields
                  .filter((f) => f.type !== "textarea")
                  .map((f) => (
                    <th key={f.key}>{f.label}</th>
                  ))}
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  {config.fields
                    .filter((f) => f.type !== "textarea")
                    .map((f) => (
                      <td key={f.key}>{display(row, f.key, f.type)}</td>
                    ))}
                  <td>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        disabled={busy}
                        onClick={() => {
                          setEditing(row);
                          setError("");
                          setMessage("");
                          document
                            .getElementById("record-editor")
                            ?.scrollIntoView({ behavior: "smooth" });
                        }}
                      >
                        Editar
                      </Button>
                      <Button
                        variant="outline"
                        disabled={busy}
                        onClick={() => remove(row)}
                      >
                        Eliminar
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && (
          <p className="muted mt-5">No hay registros para esta búsqueda.</p>
        )}
        <div className="flex items-center gap-4 mt-5">
          <Button
            variant="outline"
            disabled={page === 1 || busy}
            onClick={() => setPage(page - 1)}
          >
            Anterior
          </Button>
          <span className="text-sm">
            Página {page} · {total} registros
          </span>
          <Button
            variant="outline"
            disabled={page * 20 >= total || busy}
            onClick={() => setPage(page + 1)}
          >
            Siguiente
          </Button>
        </div>
      </section>
      <section className="panel mt-6" id="record-editor">
        <h2>
          {editing ? "Editar registro" : "Crear registro"} · {config.label}
        </h2>
        <form key={`${entity}:${editing?.id ?? "new"}`} onSubmit={save}>
          <div className="grid-cards !mt-0">
            {config.fields.map((field) => {
              let value =
                editing?.[field.key] ??
                (field.type === "color" ? "#0f766e" : "");
              if (value && field.type === "datetime-local")
                value = new Date(
                  new Date(String(value)).getTime() - 5 * 3600000,
                )
                  .toISOString()
                  .slice(0, 16);
              const options =
                field.type === "line"
                  ? network.lines
                  : field.type === "stop"
                    ? network.stops
                    : field.type === "route"
                      ? network.routes
                      : null;
              return (
                <div className="field" key={field.key}>
                  <label htmlFor={`f-${field.key}`}>
                    {field.label}
                    {field.optional ? " (opcional)" : ""}
                  </label>
                  {options ? (
                    <select
                      id={`f-${field.key}`}
                      name={field.key}
                      required={!field.optional}
                      defaultValue={String(value)}
                    >
                      <option value="">
                        {field.optional ? "Sin asociación" : "Seleccionar"}
                      </option>
                      {options.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name}
                        </option>
                      ))}
                    </select>
                  ) : field.type === "direction" ? (
                    <select
                      id={`f-${field.key}`}
                      name={field.key}
                      defaultValue={String(value || 0)}
                    >
                      <option value="0">Ida</option>
                      <option value="1">Regreso</option>
                    </select>
                  ) : field.type === "textarea" ? (
                    <textarea
                      id={`f-${field.key}`}
                      name={field.key}
                      defaultValue={String(value)}
                      required
                      rows={4}
                      maxLength={2000}
                    />
                  ) : (
                    <input
                      id={`f-${field.key}`}
                      name={field.key}
                      type={field.type}
                      defaultValue={String(value)}
                      required={!field.optional}
                      step={field.type === "number" ? "any" : undefined}
                      maxLength={field.key === "code" ? 20 : 150}
                      min={
                        field.key === "latitude"
                          ? -90
                          : field.key === "longitude"
                            ? -180
                            : undefined
                      }
                      max={
                        field.key === "latitude"
                          ? 90
                          : field.key === "longitude"
                            ? 180
                            : undefined
                      }
                    />
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex gap-3">
            <Button disabled={busy}>
              {busy
                ? "Guardando…"
                : editing
                  ? "Guardar cambios"
                  : "Crear registro"}
            </Button>
            {editing && (
              <Button
                variant="outline"
                type="button"
                disabled={busy}
                onClick={() => setEditing(null)}
              >
                Cancelar edición
              </Button>
            )}
          </div>
        </form>
      </section>
      <div aria-live="polite">
        {message && <p className="notice mt-4">{message}</p>}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </div>
      <SequenceEditor network={network} />
    </>
  );
}
