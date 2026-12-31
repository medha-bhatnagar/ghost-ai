import { defineConfig, devices } from "@playwright/test"

import { APP_URL } from "./tests/e2e/support/config"

const isCI = Boolean(process.env.CI)

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
  fullyParallel: true,
  forbidOnly: isCI,
  // No retries: a flaky test should be visible, not hidden.
  retries: 0,
  reporter: isCI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: APP_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: devices["Desktop Chrome"] }],
  webServer: {
    command: "npx tsx tests/e2e/support/server.ts",
    url: `${APP_URL}/sign-in`,
    timeout: 240_000,
    // Lets `npm run test:e2e:server` stay running between local runs.
    reuseExistingServer: !isCI,
    gracefulShutdown: { signal: "SIGTERM", timeout: 10_000 },
    stdout: isCI ? "pipe" : "ignore",
  },
})
