import { test, expect } from "@playwright/test";
test("autocompleta la cuenta de presentación sin enviarla hasta confirmar", async ({
  page,
}) => {
  let submissions = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/api/auth") && request.method() === "POST")
      submissions++;
  });
  await page.goto("/login");
  await expect(page.getByLabel("Correo electrónico")).toHaveValue(
    "ana@example.test",
  );
  await expect(page.getByLabel("Contraseña")).toHaveValue("test-password-123");
  expect(submissions).toBe(0);
  await page
    .getByRole("button", { name: "Crear una cuenta", exact: true })
    .click();
  await expect(page.getByLabel("Correo electrónico")).toHaveValue("");
  await expect(page.getByLabel("Contraseña")).toHaveValue("");
  await page.getByRole("button", { name: "Ya tengo una cuenta" }).click();
  await expect(page.getByLabel("Correo electrónico")).toHaveValue(
    "ana@example.test",
  );
  await expect(page.getByLabel("Contraseña")).toHaveValue("test-password-123");
  await page
    .getByRole("button", { name: "Iniciar sesión", exact: true })
    .click();
  await expect(page).toHaveURL(/\/favoritos$/);
  expect(submissions).toBe(1);
});
