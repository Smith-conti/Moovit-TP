import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("../src/lib/supabase/server", () => ({
  isConfigured: vi.fn(() => true),
  supabaseServer: vi.fn(),
}));
import { supabaseServer } from "../src/lib/supabase/server";
import { POST } from "../src/app/api/auth/route";
const signInWithPassword = vi.fn(),
  signUp = vi.fn(),
  signOut = vi.fn();
const req = (body: unknown) =>
  new Request("http://localhost:3000/api/auth", {
    method: "POST",
    headers: {
      origin: "http://localhost:3000",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(supabaseServer).mockResolvedValue({
    auth: { signInWithPassword, signUp, signOut },
  } as unknown as Awaited<ReturnType<typeof supabaseServer>>);
});
describe("acceso de cuentas", () => {
  it("valida credenciales antes de contactar Auth", async () => {
    expect(
      (await POST(req({ action: "login", email: "inválido", password: "123" })))
        .status,
    ).toBe(400);
    expect(signInWithPassword).not.toHaveBeenCalled();
  });
  it("autentica mediante Supabase", async () => {
    signInWithPassword.mockResolvedValue({ error: null });
    expect(
      (
        await POST(
          req({
            action: "login",
            email: "test@example.com",
            password: "password-123",
          }),
        )
      ).status,
    ).toBe(200);
    expect(signInWithPassword).toHaveBeenCalledWith({
      email: "test@example.com",
      password: "password-123",
    });
  });
  it("informa errores sin exponer detalles del proveedor", async () => {
    signInWithPassword.mockResolvedValue({
      error: { status: 400, message: "internal detail" },
    });
    const response = await POST(
      req({
        action: "login",
        email: "test@example.com",
        password: "password-123",
      }),
    );
    expect(response.status).toBe(400);
    expect(JSON.stringify(await response.json())).not.toContain(
      "internal detail",
    );
  });
  it("prepara confirmación de correo con un callback local fijo", async () => {
    signUp.mockResolvedValue({ data: { session: null }, error: null });
    const response = await POST(
      req({
        action: "signup",
        email: "test@example.com",
        password: "password-123",
        redirect: "https://otro.example",
      }),
    );
    expect(await response.json()).toMatchObject({ confirmationRequired: true });
    expect(signUp).toHaveBeenCalledWith({
      email: "test@example.com",
      password: "password-123",
      options: { emailRedirectTo: "http://localhost:3000/auth/callback" },
    });
  });
  it("cierra sesión mediante Supabase", async () => {
    signOut.mockResolvedValue({ error: null });
    expect((await POST(req({ action: "logout" }))).status).toBe(200);
    expect(signOut).toHaveBeenCalledOnce();
  });
});
