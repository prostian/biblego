import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://localhost:4173";

export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL },
  webServer: [
    { command: "npm run preview", url: baseURL, reuseExistingServer: true },
    // Testseite des Leistungstests (karte-leistung.spec.ts), nicht in dist/
    {
      command: "npx vite --port 5174 --strictPort",
      url: "http://localhost:5174/tests/e2e/karte-leistung.html",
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
