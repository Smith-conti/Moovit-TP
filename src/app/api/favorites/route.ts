import { z } from "zod";
import { requireUser } from "@/lib/auth/require-user";
import { HttpError, sameOrigin, readJson, failure } from "@/lib/http";
const target = z
  .object({ kind: z.enum(["line", "stop"]), targetId: z.uuid() })
  .strict();
export async function GET() {
  try {
    const { db, user } = await requireUser();
    const { data, error } = await db
      .from("favorites")
      .select("id,line_id,stop_id")
      .eq("user_id", user.id);
    if (error) throw error;
    return Response.json(
      { data },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return failure(error);
  }
}
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const { db, user } = await requireUser();
    const parsed = target.safeParse(await readJson(request));
    if (!parsed.success) throw new HttpError(400, "Favorito inválido.");
    const field = parsed.data.kind === "line" ? "line_id" : "stop_id";
    const { error } = await db
      .from("favorites")
      .insert({ user_id: user.id, [field]: parsed.data.targetId });
    if (error && error.code !== "23505")
      throw new HttpError(
        400,
        "No se pudo guardar. Comprueba que la línea o parada existe.",
      );
    return Response.json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
export async function DELETE(request: Request) {
  try {
    sameOrigin(request);
    const { db, user } = await requireUser();
    const parsed = target.safeParse(await readJson(request));
    if (!parsed.success) throw new HttpError(400, "Favorito inválido.");
    const field = parsed.data.kind === "line" ? "line_id" : "stop_id";
    const { error } = await db
      .from("favorites")
      .delete()
      .eq("user_id", user.id)
      .eq(field, parsed.data.targetId);
    if (error) throw error;
    return Response.json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
