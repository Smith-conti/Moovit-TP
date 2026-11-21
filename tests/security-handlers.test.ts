import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("../src/lib/auth/require-user", () => ({ requireUser: vi.fn() }));
import { requireUser } from "../src/lib/auth/require-user";
import { HttpError } from "../src/lib/http";
import {
  POST as favoritePost,
  DELETE as favoriteDelete,
} from "../src/app/api/favorites/route";
import { POST as adminPost } from "../src/app/api/admin/[entity]/route";
import { PUT as sequencePut } from "../src/app/api/admin/sequences/route";
const userId = "90000000-0000-4000-8000-000000000001",
  targetId = "10000000-0000-4000-8000-000000000001";
const request = (
  path: string,
  body: unknown,
  origin = "http://localhost:3000",
) =>
  new Request(`http://localhost:3000${path}`, {
    method: "POST",
    headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
const insert = vi.fn(),
  eq = vi.fn(),
  remove = vi.fn(() => ({ eq })),
  from = vi.fn(() => ({ insert, delete: remove }));
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireUser).mockResolvedValue({
    user: { id: userId },
    db: { from },
  } as unknown as Awaited<ReturnType<typeof requireUser>>);
});
describe("autorización de mutaciones", () => {
  it("rechaza solicitudes desde otro origen antes de acceder a datos", async () => {
    const response = await favoritePost(
      request(
        "/api/favorites",
        { kind: "stop", targetId },
        "https://otro.example",
      ),
    );
    expect(response.status).toBe(403);
    expect(requireUser).not.toHaveBeenCalled();
    expect(from).not.toHaveBeenCalled();
  });
  it("exige sesión para guardar favoritos", async () => {
    vi.mocked(requireUser).mockRejectedValue(
      new HttpError(401, "Inicia sesión."),
    );
    expect(
      (
        await favoritePost(
          request("/api/favorites", { kind: "stop", targetId }),
        )
      ).status,
    ).toBe(401);
    expect(from).not.toHaveBeenCalled();
  });
  it("rechaza un propietario enviado por el cliente", async () => {
    expect(
      (
        await favoritePost(
          request("/api/favorites", {
            kind: "stop",
            targetId,
            user_id: "otro",
          }),
        )
      ).status,
    ).toBe(400);
    expect(insert).not.toHaveBeenCalled();
  });
  it("guarda siempre con el propietario verificado y tolera duplicados", async () => {
    insert.mockResolvedValue({ error: { code: "23505" } });
    expect(
      (
        await favoritePost(
          request("/api/favorites", { kind: "stop", targetId }),
        )
      ).status,
    ).toBe(200);
    expect(insert).toHaveBeenCalledWith({ user_id: userId, stop_id: targetId });
  });
  it("restringe la eliminación al propietario", async () => {
    const second = vi.fn().mockResolvedValue({ error: null });
    eq.mockReturnValue({ eq: second });
    expect(
      (
        await favoriteDelete(
          request("/api/favorites", { kind: "stop", targetId }),
        )
      ).status,
    ).toBe(200);
    expect(eq).toHaveBeenCalledWith("user_id", userId);
    expect(second).toHaveBeenCalledWith("stop_id", targetId);
  });
  it("exige permiso administrativo antes de escribir", async () => {
    vi.mocked(requireUser).mockRejectedValue(
      new HttpError(403, "Sin permiso."),
    );
    const response = await adminPost(
      request("/api/admin/lines", {
        values: { name: "Demo", code: "D4", color: "#0f766e" },
      }),
      { params: Promise.resolve({ entity: "lines" }) },
    );
    expect(response.status).toBe(403);
    expect(requireUser).toHaveBeenCalledWith(true);
    expect(from).not.toHaveBeenCalled();
  });
  it("no expone tablas arbitrarias a través del CRUD", async () => {
    expect(
      (
        await adminPost(request("/api/admin/admin_users", { values: {} }), {
          params: Promise.resolve({ entity: "admin_users" }),
        })
      ).status,
    ).toBe(404);
    expect(from).not.toHaveBeenCalled();
  });
  it("protege también la sustitución de secuencias", async () => {
    vi.mocked(requireUser).mockRejectedValue(
      new HttpError(403, "Sin permiso."),
    );
    expect(
      (await sequencePut(request("/api/admin/sequences", {}))).status,
    ).toBe(403);
    expect(requireUser).toHaveBeenCalledWith(true);
  });
});
