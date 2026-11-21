import { z } from "zod";
import { requireUser } from "@/lib/auth/require-user";
import { HttpError, sameOrigin, readJson, failure } from "@/lib/http";
import { adminSchemas } from "@/features/admin/schemas";
function entitySchema(entity: string) {
  if (!Object.hasOwn(adminSchemas, entity))
    throw new HttpError(404, "Sección inexistente.");
  return adminSchemas[entity as keyof typeof adminSchemas];
}
function databaseError(code: string) {
  if (code === "23503")
    return new HttpError(
      409,
      "El registro está relacionado con otros datos. Revisa sus relaciones antes de eliminarlo.",
    );
  if (code === "23505")
    return new HttpError(409, "Ya existe un registro con esos valores.");
  if (code === "42501")
    return new HttpError(403, "No tienes permisos para esta operación.");
  return new HttpError(
    400,
    "No se pudo guardar. Revisa los datos y sus relaciones.",
  );
}
export async function GET(
  request: Request,
  { params }: { params: Promise<{ entity: string }> },
) {
  try {
    const { entity } = await params;
    entitySchema(entity);
    const { db } = await requireUser(true);
    const url = new URL(request.url);
    const input = z
      .object({
        page: z.coerce.number().int().min(1).max(10000).default(1),
        q: z.string().max(100).default(""),
      })
      .safeParse(Object.fromEntries(url.searchParams));
    if (!input.success) throw new HttpError(400, "Búsqueda inválida.");
    const { page, q } = input.data;
    let query = db
      .from(entity)
      .select("*", { count: "exact" })
      .order("id")
      .range((page - 1) * 20, page * 20 - 1);
    if (q) {
      const field =
        entity === "schedules"
          ? "departure_time"
          : entity === "service_alerts"
            ? "title"
            : "name";
      if (field === "departure_time") {
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(q))
          throw new HttpError(400, "Busca un horario con el formato HH:MM.");
        query = query.eq(field, q);
      } else
        query = query.ilike(
          field,
          `%${q.replaceAll("%", "").replaceAll("_", "")}%`,
        );
    }
    const { data, error, count } = await query;
    if (error) throw error;
    return Response.json(
      { data, page, total: count },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return failure(error);
  }
}
async function mutate(
  request: Request,
  params: Promise<{ entity: string }>,
  method: "POST" | "PATCH" | "DELETE",
) {
  try {
    sameOrigin(request);
    const { entity } = await params;
    const schema = entitySchema(entity);
    const { db } = await requireUser(true);
    const body = await readJson(request);
    if (method === "DELETE") {
      const parsed = z.object({ id: z.uuid() }).strict().safeParse(body);
      if (!parsed.success) throw new HttpError(400, "Registro inválido.");
      const { data, error } = await db
        .from(entity)
        .delete()
        .eq("id", parsed.data.id)
        .select("id");
      if (error) throw databaseError(error.code);
      if (!data?.length) throw new HttpError(404, "El registro ya no existe.");
    } else {
      const envelope = z
        .object({
          id: method === "PATCH" ? z.uuid() : z.undefined().optional(),
          values: z.record(z.string(), z.unknown()),
        })
        .strict()
        .safeParse(body);
      if (!envelope.success) throw new HttpError(400, "Formulario inválido.");
      const parsed = schema.safeParse(envelope.data.values);
      if (!parsed.success)
        throw new HttpError(
          400,
          parsed.error.issues[0]?.message ?? "Datos inválidos.",
        );
      const values: Record<string, unknown> = {
        ...parsed.data,
        ...(["lines", "stops", "service_alerts"].includes(entity)
          ? { is_demo: true }
          : {}),
      };
      const query =
        method === "POST"
          ? db.from(entity).insert(values)
          : db.from(entity).update(values).eq("id", envelope.data.id!);
      const { data, error } = await query.select("id");
      if (error) throw databaseError(error.code);
      if (!data?.length) throw new HttpError(404, "El registro ya no existe.");
    }
    return Response.json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
export async function POST(
  request: Request,
  { params }: { params: Promise<{ entity: string }> },
) {
  return mutate(request, params, "POST");
}
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ entity: string }> },
) {
  return mutate(request, params, "PATCH");
}
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ entity: string }> },
) {
  return mutate(request, params, "DELETE");
}
