import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "pwa.spec.ts",
  outputDir: "test-results/pwa",
  workers: 1,
  use: { baseURL: "http://localhost:3111", channel: process.env.PLAYWRIGHT_CHANNEL },
  webServer: {
    command: process.env.PWA_PRODUCTION === "1" ? "npm run start -- --port 3111" : "npm run dev -- --port 3111",
    url: "http://localhost:3111",
    reuseExistingServer: false,
    timeout: 120000,
    env: { CUSCO_QA: "1", NEXT_PUBLIC_ENABLE_PWA: "1", NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "" },
  },
});
