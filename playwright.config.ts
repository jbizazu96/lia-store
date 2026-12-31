import {defineConfig, devices} from "@playwright/test";

/* Not 127.0.0.1, where Next.js cannot show the admin at admin.localhost. */
const port = 3000;

export default defineConfig({
  testDir: "./tests/e2e",
  outputDir: "test-results",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [["list"], ["html", {outputFolder: "playwright-report", open: "never"}]],
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  webServer: {
    command: `npm run dev -- --hostname localhost --port ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    {name: "mobile-chromium", use: {...devices["Pixel 7"]}},
    {name: "desktop-chromium", use: {...devices["Desktop Chrome"]}},
  ],
});
