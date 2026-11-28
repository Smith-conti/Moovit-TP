import { readFileSync, writeFileSync } from "node:fs";
const root = new URL("../", import.meta.url);
const reference = JSON.parse(readFileSync(new URL("src/data/cusco-route-sequences.json", root), "utf8"));
const aliases = { puertaunsaac: "universidadsanantonioabad", prado: "manuelprado", wanchaq: "mercadowanchaq", garcilazo: "garcilaso", tecte: "teqte" };
const normalize = (name) => {
  const key = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  return aliases[key] ?? key;
};
const generic = new Set(["noname", "esquina", "parque", "final", "primero", "segundo", "tercero", "cuarto", "quinto", "sexto", "septimo", "gradas", "puente", "entrada", "mercado", "cruce", "colegio", "terminal", "control", "grifo", "subida", "bajada"]);
function anchors(target, source) {
  const a = target.map(normalize), b = source.map((stop) => normalize(stop.name));
  const table = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  const equal = (i, j) => !generic.has(a[i]) && a[i] === b[j];
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
    table[i][j] = equal(i, j) ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
  const result = [];
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (equal(i, j)) { result.push([i++, j++]); }
    else if (table[i + 1][j] >= table[i][j + 1]) i++;
    else j++;
  }
  return result;
}
function meters(a, b) {
  const lat = (a[1] + b[1]) * Math.PI / 360;
  return Math.hypot((a[0] - b[0]) * Math.cos(lat), a[1] - b[1]) * 111195;
}
function projectStop(stop, coordinates, distances, minimum) {
  const point = [stop.longitude, stop.latitude];
  let best = { error: Infinity, distance: minimum };
  for (let i = 0; i < coordinates.length - 1; i++) {
    if (distances[i + 1] < minimum) continue;
    const a = coordinates[i], b = coordinates[i + 1];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const lower = Math.max(0, (minimum - distances[i]) / Math.max(0.001, distances[i + 1] - distances[i]));
    const fraction = Math.max(lower, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    const projected = [a[0] + fraction * dx, a[1] + fraction * dy];
    const error = meters(point, projected);
    if (error < best.error) best = { error, distance: distances[i] + fraction * (distances[i + 1] - distances[i]) };
  }
  if (best.error > 250) throw new Error(`Stop is not on published geometry: ${stop.name} (${best.error} m)`);
  return best.distance;
}
const shapes = [];
for (const route of reference.routes) {
  const source = JSON.parse(readFileSync(new URL(`data/cusco-shape-sources/${route.code}.json`, root), "utf8"));
  const scores = route.directions.map((direction) => source.trips.map((trip) => anchors(direction.stops, trip.stops)));
  const assignment = scores[0][0].length + scores[1][1].length >= scores[0][1].length + scores[1][0].length ? [0, 1] : [1, 0];
  route.directions.forEach((direction, index) => {
    const trip = source.trips[assignment[index]], matches = scores[index][assignment[index]];
    if (matches.length < 3 || matches.at(-1)[0] - matches[0][0] < direction.count * .35) throw new Error(`Insufficient direction correspondence: ${route.code} ${direction.name}`);
    const coordinates = trip.coordinates;
    const distances = [0];
    coordinates.slice(1).forEach((point, i) => distances.push(distances.at(-1) + meters(coordinates[i], point)));
    const sourceOffsets = [];
    for (const stop of trip.stops) sourceOffsets.push(projectStop(stop, coordinates, distances, sourceOffsets.at(-1) ?? 0));
    const mapping = matches.map(([target, sourceIndex]) => [target, sourceOffsets[sourceIndex]]);
    if (mapping[0][0] !== 0) mapping.unshift([0, 0]);
    if (mapping.at(-1)[0] !== direction.count - 1) mapping.push([direction.count - 1, distances.at(-1)]);
    const stopOffsets = direction.stops.map((_, i) => {
      const right = mapping.findIndex(([target]) => target >= i);
      if (right === 0) return mapping[0][1];
      const [a, start] = mapping[right - 1], [b, end] = mapping[right];
      return Number((start + (end - start) * (i - a) / (b - a)).toFixed(2));
    });
    shapes.push({ key: `${route.code}:${index}`, sourceUrl: source.sourceUrl, sourceUpdatedAt: source.sourceUpdatedAt, generatedAt: source.retrievedAt, stopNames: direction.stops, matchedStopIndices: matches.map(([target]) => target), coordinates, distances: distances.map((distance) => Number(distance.toFixed(2))), stopOffsets });
    console.log(`${route.code}:${index} ${direction.name}: ${matches.length}/${direction.count} named anchors, ${(distances.at(-1) / 1000).toFixed(1)} km`);
  });
}
writeFileSync(new URL("src/data/cusco-route-shapes.json", root), JSON.stringify({ source: "WikiRoutes (trazado colaborativo referencial)", approximate: true, shapes }, null, 2) + "\n");
