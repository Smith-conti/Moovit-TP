import { getServiceSnapshot } from "@/features/service/repository";
export async function GET() {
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
