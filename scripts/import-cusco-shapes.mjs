import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { setTimeout } from "node:timers/promises";

// Read the same public map payload used by WikiRoutes' published web client.
// Normalization mirrors wr-map-core.c37dde06.js. Fail closed on changed formats.
const root = new URL("../", import.meta.url);
const folder = new URL("data/cusco-shape-sources/", root);
mkdirSync(folder, { recursive: true });
const sequences = JSON.parse(readFileSync(new URL("src/data/cusco-route-sequences.json", root), "utf8"));
const headers = { "User-Agent": "CuscoConecta/0.1 (public route map research)", Accept: "application/json" };
async function get(url, extra = {}) {
  const response = await fetch(url, { headers: { ...headers, ...extra }, signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.text();
}
const latOffsets = [5.331, 6.812, 9.315, .233, 5.187, 4.778, 4.163, 5.886];
const lonOffsets = [7.882, 7.05, 3.84, 1.77, .21, 4.41, 4.012, 1.366];
const textKey = [41, 17, 83, 29, 61, 7, 53, 97, 13, 71, 37, 89, 23, 67, 11, 79];
function decode(value) {
  if (typeof value === "string") return Array.from(value, (char, i) => String.fromCharCode(char.charCodeAt(0) ^ textKey[i % 16])).join("");
  if (Array.isArray(value)) return value.map(decode);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, decode(item)]));
  return value;
}
function unshift(points) {
  points.forEach((point, index) => {
    point.latitude = Number((point.latitude - latOffsets[index % 8]).toFixed(7));
    point.longitude = Number((point.longitude - lonOffsets[index % 8]).toFixed(7));
  });
}
function valid(point) {
  return Number.isFinite(point.latitude) && Number.isFinite(point.longitude) && point.latitude > -13.7 && point.latitude < -13.3 && point.longitude > -72.2 && point.longitude < -71.6;
}
const catalog = await get("https://wikiroutes.info/es/cusco/catalog");
for (const route of sequences.routes) {
  const path = new URL(`${route.code}.json`, folder);
  if (existsSync(path)) continue;
  const id = catalog.match(new RegExp(`title=['"]${route.code}['"][^>]*href=['"][^'"]*routes=(\\d+)`))?.[1];
  if (!id) throw new Error(`Missing public map: ${route.code}`);
  const sourceUrl = `https://wikiroutes.info/es/cusco?routes=${id}`;
  const html = await get(sourceUrl);
  const token = html.match(/tk:\s*'([^']+)'/)?.[1];
  if (!token) throw new Error(`Missing public map context: ${route.code}`);
  const payload = JSON.parse(await get(`https://wikiroutes.info/es/api/wr/route/${id}`, { "X-WR-T": token }));
  if (payload.shifted) for (const trip of payload.trips) {
    unshift(trip.line.coordinates);
    unshift(trip.line.stops);
    for (const part of trip.line.lineParts ?? []) {
      unshift(part.coordinates);
      unshift([part.stopStart, part.stopEnd]);
    }
  }
  const result = decode(payload);
  const trips = result.trips.map((trip) => ({
    order: trip.order,
    stops: trip.line.stops.map(({ name, latitude, longitude }) => ({ name, latitude, longitude })),
    coordinates: trip.line.coordinates.map(({ latitude, longitude }) => [longitude, latitude]),
  }));
  if (result.name !== route.code || trips.length !== 2 || trips.some((trip) => trip.coordinates.length < 10 || trip.stops.some((point) => !valid(point)) || trip.coordinates.some(([longitude, latitude]) => !valid({ latitude, longitude })))) throw new Error(`Invalid public geometry: ${route.code}`);
  writeFileSync(path, JSON.stringify({ code: route.code, sourceUrl, retrievedAt: new Date().toISOString(), sourceUpdatedAt: result.ts, trips }, null, 2) + "\n");
  console.log(route.code, trips.map((trip) => `${trip.stops.length} stops / ${trip.coordinates.length} points`).join("; "));
  await setTimeout(1100);
}
