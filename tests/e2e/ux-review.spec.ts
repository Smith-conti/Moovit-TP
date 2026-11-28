import { test, expect } from "@playwright/test";
import { writeFileSync, mkdirSync } from "node:fs";

test("revisa las pantallas públicas en escritorio, tableta y móvil", async ({ page }) => {
  test.setTimeout(180000);
  const report: unknown[] = [];
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  mkdirSync("test-results/ux-review", { recursive: true });
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const [name, path] of [["inicio", "/"], ["paradas", "/paradas?q=Aeropuerto"], ["lineas", "/lineas"], ["detalle-linea", "/lineas/RTU-23"], ["favoritos", "/favoritos"], ["acceso", "/login"], ["no-encontrado", "/pagina-inexistente"]]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      if (["inicio", "paradas", "detalle-linea"].includes(name)) await expect(page.locator(".leaflet-container")).toBeVisible();
      if (name === "acceso") {
        await page.getByRole("button", { name: "Mostrar contraseña", exact: true }).click();
        await expect(page.getByLabel("Contraseña", { exact: true })).toHaveAttribute("type", "text");
        await page.getByRole("button", { name: "Ocultar contraseña", exact: true }).click();
      }
      const metrics = await page.evaluate(() => {
        const visible = (element: Element) => { const r = element.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
        return { viewport: innerWidth, document: document.documentElement.scrollWidth,
          headings: [...document.querySelectorAll("h1,h2,h3")].filter(visible).map((element) => ({ level: element.tagName, text: element.textContent?.trim() })),
          overflow: [...document.querySelectorAll("main *")].filter(visible).filter((element) => { const r = element.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1; }).slice(0, 12).map((element) => ({ tag: element.tagName, className: element.getAttribute("class"), text: element.textContent?.trim().slice(0, 80) })),
          unlabeledInputs: [...document.querySelectorAll<HTMLInputElement>("input,select,textarea")].filter(visible).filter((element) => !element.labels?.length && !element.getAttribute("aria-label")).map((element) => element.outerHTML.slice(0, 160)),
          unnamedButtons: [...document.querySelectorAll("button,a")].filter(visible).filter((element) => !element.textContent?.trim() && !element.getAttribute("aria-label") && !element.getAttribute("title")).map((element) => element.outerHTML.slice(0, 160)),
        };
      });
      report.push({ name, width, ...metrics });
      await page.screenshot({ path: `test-results/ux-review/${name}-${width}.png`, fullPage: false, animations: "disabled", caret: "initial" });
    }
  }
  writeFileSync("test-results/ux-review/report.json", JSON.stringify({ report, errors }, null, 2));
  expect(errors).toEqual([]);
  for (const entry of report as { name: string; width: number; document: number; viewport: number; unlabeledInputs: string[]; unnamedButtons: string[] }[]) {
    expect(entry.document, `${entry.name} ${entry.width}: horizontal overflow`).toBeLessThanOrEqual(entry.viewport);
    expect(entry.unlabeledInputs, `${entry.name} ${entry.width}: input labels`).toEqual([]);
    expect(entry.unnamedButtons, `${entry.name} ${entry.width}: names for actions`).toEqual([]);
  }
});
