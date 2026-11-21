export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function sameOrigin(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin)
    throw new HttpError(403, "Solicitud no permitida.");
}
export async function readJson(request: Request) {
  const text = await request.text();
  if (text.length > 65536)
    throw new HttpError(413, "El formulario es demasiado grande.");
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "Formulario inválido.");
  }
}
export function failure(error: unknown) {
  return Response.json(
    {
      error:
        error instanceof HttpError
          ? error.message
          : "No se pudo completar la operación. Intenta nuevamente.",
    },
    {
      status: error instanceof HttpError ? error.status : 503,
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}
