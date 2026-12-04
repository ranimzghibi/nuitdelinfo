import { defineConfig, devices } from "@playwright/test";

const externalBaseUrl = process.env.E2E_BASE_URL;
const PORT = 3100;

/**
 * By default the suite builds and starts a production server on :3100 with an
 * isolated, freshly seeded data directory (.data-e2e). Set E2E_BASE_URL to
 * point it at an already running server instead.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: externalBaseUrl ?? `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] }, grep: /@mobile/ },
  ],
  webServer: externalBaseUrl
    ? undefined
    : {
        command: `node scripts/db-reset.mjs --data-dir .data-e2e && npx next start -p ${PORT}`,
        url: `http://localhost:${PORT}/api/health`,
        timeout: 180_000,
        reuseExistingServer: false,
        env: { DATA_DIR: ".data-e2e", SEED_DEMO_DATA: "true" },
      },
});
