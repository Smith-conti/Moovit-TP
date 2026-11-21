import { readFileSync, writeFileSync } from "node:fs";
import { setTimeout } from "node:timers/promises";
const places = JSON.parse(
  readFileSync(
    new URL("../src/data/cusco-places.json", import.meta.url),
    "utf8",
  ),
);
const provider = "https://routing.openstreetmap.de/routed-car";
const routes = [];
for (const route of places.routes) {
  const stops = route.stopIds.map((id) =>
    places.stops.find((s) => s.id === id),
  );
  const coordinates = stops
    .map((s) => `${s.longitude},${s.latitude}`)
    .join(";");
  const url = new URL(`${provider}/route/v1/driving/${coordinates}`);
  url.search = new URLSearchParams({
    steps: "true",
    geometries: "geojson",
    overview: "full",
    continue_straight: "false",
    radiuses: stops.map(() => 250).join(";"),
  }).toString();
  const response = await fetch(url, {
    headers: {
      "User-Agent":
        "CuscoConecta/0.1 (reference network road geometry; local development)",
    },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok)
    throw new Error(`OSRM HTTP ${response.status} for ${route.name}`);
  const result = await response.json();
  if (
    result.code !== "Ok" ||
    result.routes[0]?.legs.length !== stops.length - 1
  )
    throw new Error(`OSRM cannot route ${route.name}`);
  const segments = result.routes[0].legs.map((leg, i) => {
    const positions = [];
    for (const step of leg.steps)
      for (const position of step.geometry.coordinates) {
        const previous = positions.at(-1);
        if (
          !previous ||
          previous[0] !== position[0] ||
          previous[1] !== position[1]
        )
          positions.push(position);
      }
    if (positions.length < 2 || leg.distance > 15000)
      throw new Error(`Invalid road segment in ${route.name}`);
    return {
      from: stops[i].id,
      to: stops[i + 1].id,
      coordinates: positions,
      distanceMeters: leg.distance,
      roadNames: [...new Set(leg.steps.map((s) => s.name).filter(Boolean))],
    };
  });
  routes.push({
    routeId: route.id,
    stops: stops.map((s) => ({
      id: s.id,
      latitude: s.latitude,
      longitude: s.longitude,
    })),
    segments,
  });
  console.log(
    `${route.name}: ${segments.length} tramos, ${Math.round(result.routes[0].distance)} m por calles.`,
  );
  await setTimeout(1100); // Provider policy: at most one request/second, single process.
}
writeFileSync(
  new URL("../src/data/cusco-roads.json", import.meta.url),
  JSON.stringify(
    {
      provider,
      source: "OSRM / OpenStreetMap",
      profile: "driving",
      generatedAt: new Date().toISOString(),
      license: "ODbL 1.0",
      routes,
    },
    null,
    2,
  ) + "\n",
);
console.log(
  "Saved road geometries. No external routing calls are made during trip searches.",
);
