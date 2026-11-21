import { requireUser } from "@/lib/auth/require-user";
import { sameOrigin, readJson, HttpError, failure } from "@/lib/http";
import { sequenceSchema } from "@/features/admin/schemas";
export async function PUT(request: Request) {
  try {
    sameOrigin(request);
    const { db } = await requireUser(true);
    const parsed = sequenceSchema.safeParse(await readJson(request));
    if (!parsed.success)
      throw new HttpError(
        400,
        parsed.error.issues[0]?.message ?? "Secuencia inválida.",
      );
    const { error } = await db.rpc("replace_route_stops", {
      p_route_id: parsed.data.routeId,
      p_stops: parsed.data.stops,
    });
    if (error) {
      if (error.code === "PGRST202")
        throw new HttpError(
          503,
          "Falta aplicar la migración 202611200002_admin_sequences.sql en Supabase.",
        );
      throw new HttpError(
        400,
        "No se pudo guardar la secuencia. Revisa el recorrido y las paradas.",
      );
    }
    return Response.json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
