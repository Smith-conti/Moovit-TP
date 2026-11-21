import { test, expect } from "@playwright/test";
test("crea una cuenta nueva y su perfil, cierra sesión y vuelve a acceder", async ({
  page,
  request,
}) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
  await page.getByLabel("Correo electrónico").fill("registro@example.test");
  await page.getByLabel("Contraseña").fill("test-password-123");
  await page
    .locator("#auth-form")
    .getByRole("button", { name: "Crear cuenta", exact: true })
    .click();
  await expect(page).toHaveURL(/\/favoritos$/);
  await expect(
    page.getByText("Sesión iniciada como registro@example.test"),
  ).toBeVisible();
  const profiles = await (
    await request.get("http://127.0.0.1:54329/__test/profiles")
  ).json();
  expect(
    profiles.some(
      (p: { display_name: string }) => p.display_name === "registro",
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await page.getByLabel("Correo electrónico").fill("registro@example.test");
  await page.getByLabel("Contraseña").fill("test-password-123");
  await page
    .getByRole("button", { name: "Iniciar sesión", exact: true })
    .click();
  await expect(
    page.getByText("Sesión iniciada como registro@example.test"),
  ).toBeVisible();
});
