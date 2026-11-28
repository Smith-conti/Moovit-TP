import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
mkdirSync("test-results/map-diagnosis", { recursive: true });
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage();
const errors = [], failures = [], responses = [];
page.on("pageerror", (error) => errors.push(error.message));
page.on("requestfailed", (request) => failures.push({ url: request.url(), error: request.failure()?.errorText }));
page.on("response", (response) => { if (/tile\.|_next\/static/.test(response.url()) && response.status() >= 400) responses.push({ url: response.url(), status: response.status() }); });
try {
  await page.goto(process.env.MAP_DIAGNOSIS_URL ?? "http://localhost:3000", { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.locator(".leaflet-container").waitFor({ timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(5000);
  console.log(JSON.stringify({ title: await page.title(), errors, failures: failures.slice(0, 15), responses: responses.slice(0, 15), placeholder: await page.locator(".map-placeholder").allTextContents(), notice: await page.locator(".map-tile-notice").allTextContents(), tiles: await page.locator(".leaflet-tile").evaluateAll((images) => images.map((image) => ({ src: image.src, complete: image.complete, width: image.naturalWidth }))), mapBounds: await page.locator(".leaflet-container").boundingBox({ timeout: 1000 }).catch(() => null) }, null, 2));
  await page.screenshot({ path: "test-results/map-diagnosis/active-server.png", fullPage: false });
} finally { await browser.close(); }
