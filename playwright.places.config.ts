import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/places",
  outputDir: "test-results/places",
  use: {
    baseURL: "http://localhost:3100",
    channel: process.env.PLAYWRIGHT_CHANNEL,
  },
  webServer: [
    {
      command: "node tests/fixtures/cusco-supabase.mjs",
      port: 54329,
      reuseExistingServer: false,
    },
    {
      command: "npm run dev -- --port 3100",
      url: "http://localhost:3100",
      reuseExistingServer: false,
      timeout: 120000,
      env: {
        CUSCO_QA: "1",
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54329",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-publishable-key",
        PRESENTATION_LOGIN_ENABLED: "true",
        PRESENTATION_LOGIN_EMAIL: "ana@example.test",
        PRESENTATION_LOGIN_PASSWORD: "test-password-123",
        PRESENTATION_LOGIN_USERNAME: "Demo",
      },
    },
  ],
});
