import { z } from "zod";
import { supabaseServer, isConfigured } from "@/lib/supabase/server";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ collection: string }> },
) {
  const { collection } = await params;
  if (!["lines", "stops"].includes(collection))
    return Response.json({ error: "No encontrado." }, { status: 404 });
  if (!isConfigured())
    return Response.json(
      { error: "Supabase no está configurado." },
      { status: 503 },
    );
  const url = new URL(request.url);
  const parsed = z
    .object({
      page: z.coerce.number().int().min(1).max(10000).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      q: z.string().max(100).default(""),
    })
    .safeParse(Object.fromEntries(url.searchParams));
  if (!parsed.success)
    return Response.json(
      { error: "Paginación o búsqueda inválida." },
      { status: 400 },
    );
  const { page, limit, q } = parsed.data;
  try {
    const db = await supabaseServer();
    let query = db
      .from(collection)
      .select(
        collection === "lines"
          ? "id,code,name,color,is_demo"
          : "id,name,latitude,longitude,is_demo",
        { count: "exact" },
      )
      .order("name")
      .range((page - 1) * limit, page * limit - 1);
    if (q)
      query = query.ilike(
        "name",
        `%${q.replaceAll("%", "").replaceAll("_", "")}%`,
      );
    const { data, error, count } = await query;
    if (error) throw error;
    return Response.json({ data, page, limit, total: count });
  } catch {
    return Response.json(
      { error: "No se pudo consultar el catálogo." },
      { status: 503 },
    );
  }
}
