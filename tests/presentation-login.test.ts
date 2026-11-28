import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { presentationLogin } from "../src/lib/auth/presentation-login";
beforeEach(() => {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("PRESENTATION_LOGIN_ENABLED", "true");
  vi.stubEnv("PRESENTATION_LOGIN_EMAIL", "presenter@example.test");
  vi.stubEnv("PRESENTATION_LOGIN_PASSWORD", "test-only-password");
  vi.stubEnv("PRESENTATION_LOGIN_USERNAME", "");
  vi.stubEnv("PRESENTATION_LOGIN_HOSTS", "localhost,127.0.0.1,[::1],192.168.0.218");
});
afterEach(() => vi.unstubAllEnvs());
describe("autocompletado de presentación", () => {
  it("admite un nombre de usuario visible para la cuenta de pruebas", () => {
    vi.stubEnv("PRESENTATION_LOGIN_USERNAME", "Demo");
    expect(presentationLogin("localhost:3000")).toEqual({ email: "presenter@example.test", password: "test-only-password", username: "Demo" });
  });
  it("rellena solo el acceso local habilitado", () =>
    expect(presentationLogin("localhost:3000")).toEqual({
      email: "presenter@example.test",
      password: "test-only-password",
    }));
  it("permanece desactivado en producción aunque se configure", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(presentationLogin("localhost:3000")).toBeUndefined();
  });
  it("no expone datos en otros hosts", () =>
    expect(presentationLogin("example.com")).toBeUndefined());
  it("permite probar desde la IP LAN autorizada sin habilitar toda la red", () => {
    expect(presentationLogin("192.168.0.218:3000")?.email).toBe("presenter@example.test");
    expect(presentationLogin("192.168.0.219:3000")).toBeUndefined();
    expect(presentationLogin("localhost.example.com:3000")).toBeUndefined();
  });
  it("requiere activación explícita y ambos valores", () => {
    vi.stubEnv("PRESENTATION_LOGIN_ENABLED", "false");
    expect(presentationLogin("localhost")).toBeUndefined();
    vi.stubEnv("PRESENTATION_LOGIN_ENABLED", "true");
    vi.stubEnv("PRESENTATION_LOGIN_PASSWORD", "");
    expect(presentationLogin("localhost")).toBeUndefined();
  });
});
