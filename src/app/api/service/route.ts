import { getServiceSnapshot } from "@/features/service/repository";
import { isConfigured } from "@/lib/supabase/server";
export async function GET() {
  if (!isConfigured())
    return Response.json(
      { error: "Supabase no está configurado." },
      { status: 503 },
    );
  try {
    return Response.json(await getServiceSnapshot(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json(
      { error: "No se pudo actualizar el estado del servicio." },
      { status: 503 },
    );
  }
}
