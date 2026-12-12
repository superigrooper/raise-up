import { env } from "node:process";
import { defineConfig, devices } from "@playwright/test";

const port = env.CI ? 3000 : 3001;
const nextDistDir = ".next-playwright";
const baseURL = `http://127.0.0.1:${port}`;
const serverCommand = env.CI
  ? "pnpm start"
  : "pnpm build && pnpm start";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(env.CI),
  retries: env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: `${serverCommand} --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 180_000,
    env: {
      NEXT_TELEMETRY_DISABLED: "1",
      NEXT_DIST_DIR: nextDistDir,
    },
  },
});
