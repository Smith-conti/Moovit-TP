export type Field = {
  key: string;
  label: string;
  type:
    | "text"
    | "number"
    | "color"
    | "time"
    | "datetime-local"
    | "textarea"
    | "line"
    | "stop"
    | "route"
    | "direction";
  optional?: boolean;
};
export const adminConfig: Record<string, { label: string; fields: Field[] }> = {
  lines: {
    label: "Líneas",
    fields: [
      { key: "code", label: "Código", type: "text" },
      { key: "name", label: "Nombre", type: "text" },
      { key: "color", label: "Color", type: "color" },
    ],
  },
  stops: {
    label: "Paradas",
    fields: [
      { key: "name", label: "Nombre", type: "text" },
      { key: "latitude", label: "Latitud", type: "number" },
      { key: "longitude", label: "Longitud", type: "number" },
    ],
  },
  routes: {
    label: "Recorridos",
    fields: [
      { key: "line_id", label: "Línea", type: "line" },
      { key: "name", label: "Nombre", type: "text" },
      { key: "direction", label: "Sentido", type: "direction" },
    ],
  },
  schedules: {
    label: "Horarios",
    fields: [
      { key: "route_id", label: "Recorrido", type: "route" },
      {
        key: "departure_time",
        label: "Salida desde la primera parada (Lima)",
        type: "time",
      },
    ],
  },
  service_alerts: {
    label: "Alertas",
    fields: [
      { key: "title", label: "Título", type: "text" },
      { key: "description", label: "Descripción", type: "textarea" },
      { key: "line_id", label: "Línea afectada", type: "line", optional: true },
      {
        key: "stop_id",
        label: "Parada afectada",
        type: "stop",
        optional: true,
      },
      {
        key: "starts_at",
        label: "Inicio (hora de Lima)",
        type: "datetime-local",
      },
      { key: "ends_at", label: "Fin (hora de Lima)", type: "datetime-local" },
    ],
  },
};
