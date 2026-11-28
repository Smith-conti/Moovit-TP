import sequences from "./cusco-route-sequences.json";

export const municipalRegistry = "https://transito.cusco.gob.pe/transitapp/index.php/_GENERAL/empresa/empresaListar";
export const researchedOn = sequences.retrievedOn;
const identities = [
  { code: "RTU-23", name: "Batman", color: "#4338ca" },
  { code: "RTU-18", name: "Correcaminos", color: "#0f766e" },
  { code: "RTU-02", name: "Satélite", color: "#b45309" },
  { code: "RTU-01", name: "Patrón de San Jerónimo", color: "#be123c" },
  { code: "RTU-04", name: "El Dorado", color: "#a16207" },
  { code: "RTU-05", name: "Pegaso", color: "#7e22ce" },
  { code: "RTU-09", name: "Liebre", color: "#0369a1" },
  { code: "RTU-10", name: "Columbia", color: "#047857" },
  { code: "RTU-15", name: "Rápidos", color: "#c2410c" },
  { code: "RTU-17", name: "Ttio la Florida", color: "#0e7490" },
];

export const cuscoOperators = identities.map((operator) => ({
  ...operator,
  hours: operator.code === "RTU-23"
    ? "Horario pendiente de confirmar con el operador"
    : `${operator.code === "RTU-05" ? "06:00" : "05:00"}–22:00 · todos los días · America/Lima`,
  note: operator.code === "RTU-23"
    ? "Moovit publica 05:30–10:30; WikiRoutes publica 05:30–22:30 (actualización de 2023). El planificador usa solo la franja matinal compartida; operación por confirmar."
    : "Recorridos completos y franja de servicio publicados por Moovit. Tiempos del planificador estimados; sin llegadas en vivo.",
  alternateSource: operator.code === "RTU-23" ? "https://wikiroutes.info/en/cusco?routes=91704" : null,
  directions: sequences.routes.find((route) => route.code === operator.code)!.directions.map((direction) => ({
    name: direction.name, count: direction.count, url: direction.sourceUrl, stops: direction.stops,
    durationMinutes: direction.durationMinutes,
  })),
}));

export function searchCuscoOperators(query: string) {
  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es");
  const term = normalize(query.trim());
  return cuscoOperators.filter((line) => normalize([line.code, line.name, ...line.directions.flatMap((d) => [d.name, ...d.stops])].join(" ")).includes(term));
}
