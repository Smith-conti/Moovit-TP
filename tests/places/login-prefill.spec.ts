import { test, expect } from "@playwright/test";

test("precarga la cuenta de pruebas sin iniciar sesión automáticamente ni rellenar el registro", async ({ page, request }) => {
  const favicon = await request.get("/favicon.ico");
  expect(favicon.ok()).toBe(true);
  const bytes = await favicon.body();
  expect(bytes.readUInt16LE(2)).toBe(1);
  expect(bytes.readUInt16LE(4)).toBe(3);
  await page.goto("/login");
  await expect(page.locator('link[rel="icon"][href^="/favicon.ico"]')).toHaveCount(1);
  await expect(page.getByLabel("Usuario o correo electrónico", { exact: true })).toHaveValue("Demo");
  await expect(page.getByLabel("Contraseña", { exact: true })).toHaveValue("test-password-123");
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
  await expect(page.getByLabel("Correo electrónico", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("Contraseña", { exact: true })).toHaveValue("");
  await page.getByRole("button", { name: "Acceder", exact: true }).click();
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
  await expect(page).toHaveURL(/\/favoritos$/);
});

test("permite cerrar sesión desde el encabezado en móvil y conserva la sesión si falla la solicitud", async ({ page, context }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
  await expect(page).toHaveURL(/\/favoritos$/);
  await page.goto("/lineas");
  await page.setViewportSize({ width: 320, height: 844 });
  const account = page.locator("header .account-menu");
  await account.locator("summary").click();
  await expect(account.getByRole("button", { name: "Cerrar sesión", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: test.info().outputPath("cerrar-sesion-mobile.png") });
  await page.route("**/api/auth", (route) => route.fulfill({ status: 503, json: { error: "test" } }));
  await account.getByRole("button", { name: "Cerrar sesión", exact: true }).click();
  await expect(account.getByRole("alert")).toHaveText("No se pudo cerrar la sesión.");
  await expect(page).toHaveURL(/\/lineas$/);
  await page.unroute("**/api/auth");
  await account.getByRole("button", { name: "Cerrar sesión", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator("header .account-menu")).toHaveCount(0);
  expect((await context.cookies()).filter((cookie) => cookie.name.startsWith("sb-") && cookie.value)).toHaveLength(0);
  await page.goto("/favoritos");
  await expect(page.getByText("Sesión iniciada como", { exact: false })).toHaveCount(0);
});
