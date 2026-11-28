import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: ["cusco-network.spec.ts", "configuration.spec.ts", "map-loading.spec.ts", "ux-review.spec.ts"],
  outputDir: "test-results/routes",
  workers: 1,
  use: { baseURL: "http://localhost:3110", channel: process.env.PLAYWRIGHT_CHANNEL },
  webServer: {
    command: "npm run dev -- --port 3110",
    url: "http://localhost:3110", reuseExistingServer: false, timeout: 120000,
    env: { CUSCO_QA: "1", NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "" },
  },
});
