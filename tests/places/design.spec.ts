import { test, expect } from "@playwright/test";
test("diseño de las pantallas públicas en escritorio y móvil", async ({
  page,
}) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 1000 });
  for (const [path, title, name] of [
    ["/direcciones", "Tu próximo viaje,", "direcciones"],
    ["/lineas", "Líneas de Cusco", "lineas"],
    ["/paradas", "Paradas y lugares de Cusco", "paradas"],
    ["/login", "Bienvenido de nuevo", "login"],
    ["/favoritos", "Tus favoritos", "favoritos"],
  ] as const) {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { level: 1 }).filter({ hasText: title }),
    ).toBeVisible();
    if (["direcciones", "paradas"].includes(name))
      await expect(page.locator(".leaflet-container")).toBeVisible();
    if (["direcciones", "paradas"].includes(name))
      await page.waitForFunction(() => {
        const tiles = Array.from(
          document.querySelectorAll<HTMLImageElement>(".leaflet-tile"),
        );
        return tiles.length > 0 && tiles.every((tile) => tile.complete);
      });
    if (name === "login") {
      await page
        .getByRole("button", { name: "Crear una cuenta", exact: true })
        .click();
      await page.getByRole("button", { name: "Ya tengo una cuenta" }).click();
      await expect(
        page.getByRole("heading", { name: "Bienvenido de nuevo" }),
      ).toBeVisible();
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/design/${name}-desktop.png`,
      fullPage: true,
      animations: "disabled",
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(
      page.getByRole("navigation", { name: "Navegación móvil" }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/design/${name}-mobile.png`,
      fullPage: true,
      animations: "disabled",
    });
    await page.setViewportSize({ width: 1440, height: 1000 });
  }
  expect(errors).toEqual([]);
});
test("diseño de favoritos con sesión y panel administrativo", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto("/login");
  await page.getByLabel("Correo electrónico").fill("admin@example.test");
  await page.getByLabel("Contraseña").fill("test-password-123");
  await page
    .getByRole("button", { name: "Iniciar sesión", exact: true })
    .click();
  await expect(page).toHaveURL(/\/favoritos$/);
  await page.getByRole("link", { name: "Administrar red" }).click();
  await expect(
    page.getByRole("heading", { name: "Administración", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("cell", { name: "Centro histórico", exact: true }),
  ).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({
    path: "test-results/design/admin-desktop.png",
    fullPage: true,
    animations: "disabled",
  });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/design/admin-mobile.png",
    fullPage: true,
    animations: "disabled",
  });
});
