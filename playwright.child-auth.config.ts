import { defineConfig } from "@playwright/test";

// Only the isolated test export uses a synthetic, intercepted Supabase host.
export default defineConfig({
  testDir: "tests/child-auth-e2e",
  outputDir: "test-results/child-auth-contract",
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:3002",
    viewport: { width: 390, height: 844 },
    launchOptions: {
      executablePath: "/usr/bin/chromium",
      args: ["--no-sandbox"],
    },
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node tests/serve.cjs",
    env: {
      POWER_KIDS_TEST_DIST: ".child-auth-test-dist",
      POWER_KIDS_TEST_PORT: "3002",
    },
    url: "http://127.0.0.1:3002",
    reuseExistingServer: false,
  },
});
