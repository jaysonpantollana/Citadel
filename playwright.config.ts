import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // Serial: parallel browsers thrash dev-server transforms/preview CPU
  // and blow navigation timeouts on mobile viewports.
  workers: 1,
  timeout: 60000,
  reporter: [
    ["html", { outputFolder: "playwright-report" }],
    ["junit", { outputFile: "playwright-results.xml" }],
    ["json", { outputFile: "playwright-results.json" }],
  ],
  use: {
    baseURL: process.env.BASE_URL || "http://localhost:3002",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    actionTimeout: 10000,
    navigationTimeout: 30000,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // Production build + preview (not the dev server): prebuilt assets
    // load deterministically in CI and locally; a reused dev server is
    // still honoured when developing locally (reuseExistingServer).
    command: "npm run build && npm run preview -- --port 3002 --strictPort",
    url: "http://localhost:3002",
    reuseExistingServer: !process.env.CI,
    timeout: 240000,
  },
});
