// Isolated HTTP test double: never used by the normal dev/start scripts.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { randomUUID, createHmac } from "node:crypto";
const places = JSON.parse(
  readFileSync(
    new URL("../../src/data/cusco-places.json", import.meta.url),
    "utf8",
  ),
);
const started = new Date(),
  stamp = started.toISOString();
const tables = {
  stops: places.stops.map(({ id, name, latitude, longitude }) => ({
    id,
    name,
    latitude,
    longitude,
    is_demo: true,
  })),
  lines: places.lines,
  routes: places.routes.map(({ id, line_id, name, direction }) => ({
    id,
    line_id,
    name,
    direction,
  })),
  route_stops: places.routes.flatMap((r) =>
    r.stopIds.map((id, i) => ({
      route_id: r.id,
      stop_id: id,
      sequence: i,
      elapsed_seconds: i * 360,
    })),
  ),
  schedules: places.routes.flatMap((r) =>
    Array.from({ length: 32 }, (_, i) => ({
      id: `${r.id}-${i}`,
      route_id: r.id,
      departure_time: `${String(6 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}:00`,
    })),
  ),
  arrivals: [
    {
      id: randomUUID(),
      route_id: places.routes[0].id,
      stop_id: places.stops[0].id,
      observed_at: stamp,
      expected_at: new Date(+started + 480000).toISOString(),
      valid_until: new Date(+started + 900000).toISOString(),
      source: "Simulador de pruebas",
      is_demo: true,
    },
  ],
  service_alerts: [
    {
      id: randomUUID(),
      title: "Cambio de prueba en Centro histórico",
      description:
        "Aviso simulado para comprobar las alertas de líneas favoritas.",
      line_id: places.lines[0].id,
      stop_id: null,
      starts_at: "2026-01-01T00:00:00Z",
      ends_at: "2030-01-01T00:00:00Z",
      is_demo: true,
    },
  ],
  favorites: [],
  profiles: [],
};
const users = ["ana", "bruno", "admin", "diseno"].map((name, i) => ({
  id: `90000000-0000-4000-8000-00000000000${i + 1}`,
  aud: "authenticated",
  role: "authenticated",
  email: `${name}@example.test`,
  email_confirmed_at: stamp,
  created_at: stamp,
  app_metadata: { provider: "email", providers: ["email"] },
  user_metadata: {},
  identities: [],
}));
function token(user) {
  const encode = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");
  const unsigned = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: user.id, email: user.email, aud: "authenticated", role: "authenticated", iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600 })}`;
  return `${unsigned}.${createHmac("sha256", "isolated-test-fixture-only").update(unsigned).digest("base64url")}`;
}
function session(user) {
  return {
    access_token: token(user),
    refresh_token: `fixture-refresh-${user.id}`,
    token_type: "bearer",
    expires_in: 3600,
    user,
  };
}
function currentUser(request) {
  try {
    const jwt = request.headers.authorization?.replace("Bearer ", "");
    const payload = JSON.parse(Buffer.from(jwt.split(".")[1], "base64url"));
    return users.find((u) => u.id === payload.sub);
  } catch {
    return undefined;
  }
}
async function body(request) {
  let raw = "";
  for await (const chunk of request) raw += chunk;
  return raw ? JSON.parse(raw) : {};
}
function send(response, status, data, headers = {}) {
  response.writeHead(status, {
    "Content-Type": "application/json",
    ...headers,
  });
  response.end(status === 204 ? undefined : JSON.stringify(data));
}
createServer(async (request, response) => {
  try {
    const url = new URL(request.url, "http://127.0.0.1:54329");
    if (url.pathname === "/auth/v1/signup" && request.method === "POST") {
      const input = await body(request);
      if (users.some((u) => u.email === input.email))
        return send(response, 400, {
          code: "user_already_exists",
          message: "Fixture user already exists",
        });
      const user = {
        ...users[0],
        id: randomUUID(),
        email: input.email,
        user_metadata: {},
      };
      users.push(user);
      return send(response, 200, session(user));
    }
    if (url.pathname === "/auth/v1/resend" && request.method === "POST")
      return send(response, 200, {});
    if (url.pathname === "/auth/v1/token" && request.method === "POST") {
      const input = await body(request);
      const user =
        url.searchParams.get("grant_type") === "refresh_token"
          ? users.find((u) => `fixture-refresh-${u.id}` === input.refresh_token)
          : users.find(
              (u) =>
                u.email === input.email &&
                input.password === "test-password-123",
            );
      return user
        ? send(response, 200, session(user))
        : send(response, 400, {
            code: "invalid_credentials",
            message: "Invalid fixture credentials",
          });
    }
    if (url.pathname === "/auth/v1/user") {
      const user = currentUser(request);
      return user
        ? send(response, 200, user)
        : send(response, 401, { message: "No fixture session" });
    }
    if (url.pathname === "/auth/v1/logout") return send(response, 204, null);
    if (
      url.pathname === "/__test/alerts" &&
      request.method === "POST" &&
      request.headers["x-fixture-control"] === "test-only"
    ) {
      const input = await body(request);
      tables.service_alerts.push({
        id: randomUUID(),
        title: String(input.title),
        description: "Cambio simulado recibido durante la prueba.",
        line_id: places.lines[0].id,
        stop_id: null,
        starts_at: new Date(Date.now() - 1000).toISOString(),
        ends_at: "2030-01-01T00:00:00Z",
        is_demo: true,
      });
      return send(response, 200, { ok: true });
    }
    if (url.pathname === "/rest/v1/rpc/is_admin")
      return send(
        response,
        200,
        currentUser(request)?.email === "admin@example.test",
      );
    if (url.pathname === "/__test/profiles" && request.method === "GET")
      return send(response, 200, tables.profiles);
    const table = url.pathname.split("/").at(-1);
    if (!url.pathname.startsWith("/rest/v1/") || !Object.hasOwn(tables, table))
      return send(response, 404, { message: "Test resource not found" });
    const user = currentUser(request);
    if (["favorites", "profiles"].includes(table) && !user)
      return send(response, 401, {
        code: "42501",
        message: "Fixture session required",
      });
    if (table === "profiles" && request.method === "POST") {
      const input = await body(request);
      if (input.id !== user.id) return send(response, 403, { code: "42501" });
      if (!tables.profiles.some((p) => p.id === user.id))
        tables.profiles.push(input);
      return send(response, 201, []);
    }
    if (table === "favorites" && request.method === "POST") {
      const input = await body(request);
      if (input.user_id !== user.id)
        return send(response, 403, { code: "42501" });
      if (
        tables.favorites.some(
          (f) =>
            f.user_id === user.id &&
            f.line_id === (input.line_id ?? null) &&
            f.stop_id === (input.stop_id ?? null),
        )
      )
        return send(response, 409, { code: "23505" });
      const row = {
        id: randomUUID(),
        user_id: user.id,
        line_id: input.line_id ?? null,
        stop_id: input.stop_id ?? null,
      };
      tables.favorites.push(row);
      return send(response, 201, [row]);
    }
    const matches = (row) =>
      [...url.searchParams].every(([key, value]) => {
        if (value.startsWith("eq.")) return String(row[key]) === value.slice(3);
        if (value.startsWith("gt.")) return row[key] > value.slice(3);
        if (value.startsWith("gte.")) return row[key] >= value.slice(4);
        if (value.startsWith("lte.")) return row[key] <= value.slice(4);
        return true;
      });
    if (table === "favorites" && request.method === "DELETE") {
      tables.favorites = tables.favorites.filter(
        (f) => f.user_id !== user.id || !matches(f),
      );
      return send(response, 200, []);
    }
    if (!["GET", "HEAD"].includes(request.method))
      return send(response, 403, { code: "42501" });
    let rows = tables[table].filter(
      (row) =>
        (table !== "favorites" || row.user_id === user.id) &&
        (table !== "profiles" || row.id === user.id) &&
        matches(row),
    );
    const order = url.searchParams.get("order")?.split(".")[0];
    if (order)
      rows.sort((a, b) => String(a[order]).localeCompare(String(b[order])));
    const count = rows.length,
      offset = Number(url.searchParams.get("offset") || 0),
      limit = Number(url.searchParams.get("limit") || count);
    rows = rows.slice(offset, offset + limit);
    response.writeHead(200, {
      "Content-Type": "application/json",
      "Content-Range": `${offset}-${offset + rows.length - 1}/${count}`,
      "Access-Control-Expose-Headers": "Content-Range",
    });
    response.end(request.method === "HEAD" ? undefined : JSON.stringify(rows));
  } catch {
    send(response, 500, { message: "Fixture request failed" });
  }
}).listen(54329, "127.0.0.1", () =>
  console.log("Isolated Cusco test fixture on 54329"),
);
