import type { CookieOptions } from "@supabase/ssr";
// Auth is server-only in this application; the browser never needs token access.
export const sessionCookieOptions: CookieOptions = {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
};
