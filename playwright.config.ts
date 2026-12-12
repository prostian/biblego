import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://localhost:4173";

export default defineConfig({
  testDir: "tests/e2e",
  // One at a time: the fps test must not share the CPU with other tests (#48).
  workers: 1,
  use: { baseURL },
  webServer: [
    { command: "npm run preview", url: baseURL, reuseExistingServer: true },
    // Testseite der Karte (testkarte.html), nicht in dist/
    {
      command: "npx vite --port 5174 --strictPort",
      url: "http://localhost:5174/tests/e2e/testkarte.html",
      reuseExistingServer: true,
    },
  ],
  projects: [
    {
      name: "mobil",
      use: { ...devices["Pixel 7"], viewport: { width: 360, height: 640 } },
    },
    { name: "desktop", use: devices["Desktop Chrome"] },
  ],
});
