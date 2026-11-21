import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import type { CookieOptions } from "@supabase/ssr";
import { NextRequest } from "next/server";
const mocks = vi.hoisted(() => ({
  createServerClient: vi.fn(),
  getUser: vi.fn(),
}));
vi.mock("@supabase/ssr", () => ({
  createServerClient: mocks.createServerClient,
}));
import { proxy } from "../src/proxy";
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-publishable");
});
afterEach(() => vi.unstubAllEnvs());
describe("renovación de cookies de sesión", () => {
  it("no contacta Auth cuando no hay cookies de sesión", async () => {
    await proxy(new NextRequest("http://localhost:3000/lineas"));
    expect(mocks.createServerClient).not.toHaveBeenCalled();
  });
  it("propaga las cookies renovadas a la solicitud y al navegador sin caché compartida", async () => {
    mocks.createServerClient.mockImplementation(
      (
        _url: string,
        _key: string,
        options: {
          cookieOptions: CookieOptions;
          cookies: {
            setAll: (
              values: { name: string; value: string; options: CookieOptions }[],
            ) => void;
          };
        },
      ) => {
        mocks.getUser.mockImplementation(async () => {
          options.cookies.setAll([
            {
              name: "sb-test-auth-token",
              value: "renewed",
              options: options.cookieOptions,
            },
          ]);
          return { data: { user: { id: "user" } } };
        });
        return { auth: { getUser: mocks.getUser } };
      },
    );
    const request = new NextRequest("http://localhost:3000/favoritos", {
      headers: { cookie: "sb-test-auth-token=expired" },
    });
    const response = await proxy(request);
    expect(mocks.getUser).toHaveBeenCalledOnce();
    expect(request.cookies.get("sb-test-auth-token")?.value).toBe("renewed");
    expect(response.cookies.get("sb-test-auth-token")?.value).toBe("renewed");
    expect(response.cookies.get("sb-test-auth-token")?.httpOnly).toBe(true);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });
});
