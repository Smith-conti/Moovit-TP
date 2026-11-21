import { test, expect } from "@playwright/test";
test("muestra acceso y registro sin configuración sin enviar credenciales", async ({
  page,
}) => {
  await page.goto("/login");
  await expect(
    page.getByRole("heading", { name: "Bienvenido de nuevo" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Iniciar sesión", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Crear una cuenta", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Crea tu cuenta" }),
  ).toBeVisible();
  await expect(page.getByLabel("Contraseña")).toHaveAttribute(
    "autocomplete",
    "new-password",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/registro-mobile.png",
    fullPage: true,
  });
});
test("protege administración y favoritos en modo sin configuración", async ({
  request,
  page,
}) => {
  await page.goto("/admin");
  await expect(
    page.getByRole("heading", { name: "404", exact: true }),
  ).toBeVisible();
  expect((await request.get("/api/admin/lines")).status()).toBe(503);
  expect((await request.get("/api/favorites")).status()).toBe(503);
  expect(
    (
      await request.post("/api/favorites", {
        data: {
          kind: "line",
          targetId: "20000000-0000-4000-8000-000000000001",
        },
        headers: { Origin: "https://otro.example" },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.post("/api/admin/profiles", {
        data: { values: {} },
        headers: { Origin: "http://localhost:3000" },
      })
    ).status(),
  ).toBe(404);
});
