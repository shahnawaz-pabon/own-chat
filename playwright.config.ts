import { defineConfig, devices } from "@playwright/test";

const basePath = process.env.BASE_PATH ?? "";
const origin = "http://127.0.0.1:4000";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  timeout: 15_000,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    // Animations have their own tests. Everywhere else they only slow things down.
    contextOptions: { reducedMotion: "reduce" },
    baseURL: `${origin}${basePath}/`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: [
    {
      command: "node tests/serve-app.mjs",
      url: `${origin}${basePath}/`,
      reuseExistingServer: false,
    },
    {
      command: "node tests/mock-llm.mjs",
      url: "http://127.0.0.1:4010/v1/models",
      reuseExistingServer: false,
    },
  ],
});
