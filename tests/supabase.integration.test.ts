import { beforeAll, afterAll, describe, it, expect } from "vitest";
import nextEnv from "@next/env";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
nextEnv.loadEnvConfig(process.cwd());
const enabled = process.env.RUN_SUPABASE_INTEGRATION === "1";
describe.skipIf(!enabled)("RLS con cuentas dedicadas en Supabase", () => {
  let a: SupabaseClient,
    b: SupabaseClient,
    admin: SupabaseClient,
    anon: SupabaseClient;
  let userA: string,
    userB: string,
    lineId: string | undefined,
    favoriteId: string | undefined;
  beforeAll(async () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
      key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key)
      throw new Error("Falta configurar Supabase para integración.");
    const client = () =>
      createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
    a = client();
    b = client();
    admin = client();
    anon = client();
    for (const [db, prefix] of [
      [a, "TEST_USER_A"],
      [b, "TEST_USER_B"],
      [admin, "TEST_ADMIN"],
    ] as const) {
      const email = process.env[`${prefix}_EMAIL`],
        password = process.env[`${prefix}_PASSWORD`];
      if (!email || !password)
        throw new Error(`Faltan credenciales dedicadas: ${prefix}.`);
      const { error } = await db.auth.signInWithPassword({ email, password });
      if (error) throw new Error(`No se pudo autenticar ${prefix}.`);
    }
    userA = (await a.auth.getUser()).data.user!.id;
    userB = (await b.auth.getUser()).data.user!.id;
    expect(userA).not.toBe(userB);
    expect((await a.rpc("is_admin")).data).toBe(false);
    expect((await b.rpc("is_admin")).data).toBe(false);
    expect((await admin.rpc("is_admin")).data).toBe(true);
  }, 30000);
  afterAll(async () => {
    if (favoriteId) await a.from("favorites").delete().eq("id", favoriteId);
    if (lineId) await admin.from("lines").delete().eq("id", lineId);
    for (const db of [a, b, admin])
      if (db) await db.auth.signOut({ scope: "local" });
  });
  it("permite CRUD administrativo sin dar escritura a usuarios públicos", async () => {
    const suffix = crypto.randomUUID().slice(0, 8);
    const { data, error } = await admin
      .from("lines")
      .insert({
        code: `T-${suffix}`,
        name: "Prueba temporal de seguridad",
        color: "#0f766e",
        is_demo: true,
      })
      .select("id")
      .single();
    expect(error).toBeNull();
    lineId = data!.id;
    const { error: publicError } = await anon
      .from("lines")
      .insert({ code: `X-${suffix}`, name: "No autorizado" });
    expect(publicError).not.toBeNull();
    const { data: updated, error: updateError } = await a
      .from("lines")
      .update({ name: "No autorizado" })
      .eq("id", lineId!)
      .select("id");
    expect(updateError !== null || updated?.length === 0).toBe(true);
    expect(
      (
        await admin
          .from("lines")
          .update({ name: "Prueba editada" })
          .eq("id", lineId!)
          .select("name")
          .single()
      ).data?.name,
    ).toBe("Prueba editada");
    expect(
      (await a.from("admin_users").insert({ user_id: userA })).error,
    ).not.toBeNull();
  });
  it("aísla favoritos, evita duplicados y rechaza suplantación de propietario", async () => {
    expect(lineId).toBeTruthy();
    const { data, error } = await a
      .from("favorites")
      .insert({ user_id: userA, line_id: lineId })
      .select("id")
      .single();
    expect(error).toBeNull();
    favoriteId = data!.id;
    expect(
      (await b.from("favorites").select("id").eq("id", favoriteId!)).data,
    ).toEqual([]);
    expect(
      (await b.from("favorites").delete().eq("id", favoriteId!).select("id"))
        .data,
    ).toEqual([]);
    expect(
      (await a.from("favorites").select("id").eq("id", favoriteId!)).data,
    ).toHaveLength(1);
    expect(
      (await a.from("favorites").insert({ user_id: userA, line_id: lineId }))
        .error?.code,
    ).toBe("23505");
    expect(
      (await a.from("favorites").insert({ user_id: userB, line_id: lineId }))
        .error,
    ).not.toBeNull();
    expect(
      (await anon.from("favorites").insert({ user_id: userA, line_id: lineId }))
        .error,
    ).not.toBeNull();
    expect(
      (
        await a
          .from("favorites")
          .insert({ user_id: userA, line_id: lineId, stop_id: null })
      ).error?.code,
    ).toBe("23505");
  });
  it("rechaza sustituciones de secuencia para usuarios no administradores", async () => {
    const { error } = await a.rpc("replace_route_stops", {
      p_route_id: crypto.randomUUID(),
      p_stops: [],
    });
    expect(error).not.toBeNull();
  });
  it("guarda una secuencia completa y revierte cambios inválidos de forma atómica", async () => {
    expect(lineId).toBeTruthy();
    const { data: stops, error: stopError } = await admin
      .from("stops")
      .select("id")
      .order("id")
      .limit(2);
    expect(stopError).toBeNull();
    expect(stops).toHaveLength(2);
    const { data: route, error: routeError } = await admin
      .from("routes")
      .insert({
        line_id: lineId,
        name: "Recorrido temporal de prueba",
        direction: 0,
      })
      .select("id")
      .single();
    expect(routeError).toBeNull();
    const entries = stops!.map((s, i) => ({
      stop_id: s.id,
      elapsed_seconds: i * 360,
    }));
    expect(
      (
        await admin.rpc("replace_route_stops", {
          p_route_id: route!.id,
          p_stops: entries,
        })
      ).error,
    ).toBeNull();
    const before = await admin
      .from("route_stops")
      .select("stop_id,sequence,elapsed_seconds")
      .eq("route_id", route!.id)
      .order("sequence");
    expect(before.data).toHaveLength(2);
    const invalid = entries.map((s) => ({ ...s, elapsed_seconds: 0 }));
    expect(
      (
        await admin.rpc("replace_route_stops", {
          p_route_id: route!.id,
          p_stops: invalid,
        })
      ).error,
    ).not.toBeNull();
    const after = await admin
      .from("route_stops")
      .select("stop_id,sequence,elapsed_seconds")
      .eq("route_id", route!.id)
      .order("sequence");
    expect(after.data).toEqual(before.data);
  });
});
