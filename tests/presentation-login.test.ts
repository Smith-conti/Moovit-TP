import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { presentationLogin } from "../src/lib/auth/presentation-login";
beforeEach(() => {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("PRESENTATION_LOGIN_ENABLED", "true");
  vi.stubEnv("PRESENTATION_LOGIN_EMAIL", "presenter@example.test");
  vi.stubEnv("PRESENTATION_LOGIN_PASSWORD", "test-only-password");
});
afterEach(() => vi.unstubAllEnvs());
describe("autocompletado de presentación", () => {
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
  it("requiere activación explícita y ambos valores", () => {
    vi.stubEnv("PRESENTATION_LOGIN_ENABLED", "false");
    expect(presentationLogin("localhost")).toBeUndefined();
    vi.stubEnv("PRESENTATION_LOGIN_ENABLED", "true");
    vi.stubEnv("PRESENTATION_LOGIN_PASSWORD", "");
    expect(presentationLogin("localhost")).toBeUndefined();
  });
});
