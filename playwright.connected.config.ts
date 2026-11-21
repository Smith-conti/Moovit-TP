import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/connected",
  use: {
    baseURL: "http://localhost:3200",
    channel: process.env.PLAYWRIGHT_CHANNEL,
  },
  webServer: {
    command: "npm run dev -- --port 3200",
    url: "http://localhost:3200",
    reuseExistingServer: false,
    env: { CUSCO_QA: "1" },
  },
});
