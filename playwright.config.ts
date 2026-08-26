import { defineConfig, devices } from "@playwright/test";

/**
 * E2E + accessibility (axe) tests for Nova. Runs against a production build so
 * the tests exercise the same output shipped to a pilot. Everything is local:
 * no network, no backend. Run `npm run test:e2e:install` once to fetch the
 * Chromium binary, then `npm run test:e2e`.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: "npm run build -- --webpack && npm run start",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
