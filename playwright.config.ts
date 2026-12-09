import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://localhost:4173";

export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL },
  webServer: {
    command: "npm run preview",
    url: baseURL,
    reuseExistingServer: true,
  },
  projects: [
    {
      name: "mobil",
      use: { ...devices["Pixel 7"], viewport: { width: 360, height: 640 } },
    },
    { name: "desktop", use: devices["Desktop Chrome"] },
  ],
});
