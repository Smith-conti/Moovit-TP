import { z } from "zod";
import { supabaseServer, isConfigured } from "@/lib/supabase/server";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ collection: string; id: string }> },
) {
  const { collection, id } = await params;
  if (!["lines", "stops"].includes(collection))
    return Response.json({ error: "No encontrado." }, { status: 404 });
  if (!z.uuid().safeParse(id).success)
    return Response.json({ error: "Identificador inválido." }, { status: 400 });
  if (!isConfigured())
    return Response.json(
      { error: "Supabase no está configurado." },
      { status: 503 },
    );
  try {
    const db = await supabaseServer();
    const { data, error } = await db
      .from(collection)
      .select(
        collection === "lines"
          ? "id,code,name,color,is_demo"
          : "id,name,latitude,longitude,is_demo",
      )
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return data
      ? Response.json({ data })
      : Response.json({ error: "No encontrado." }, { status: 404 });
  } catch {
    return Response.json(
      { error: "No se pudo consultar el registro." },
      { status: 503 },
    );
  }
}
