// Spike #64: lokal gegen `vite preview` auf Port 4174, sonst gegen BASE_URL
// (Branch-Adresse bei IONOS).
import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.BASE_URL ?? "http://localhost:4174";

export default defineConfig({
  testDir: ".",
  timeout: 120_000,
  use: {
    ...devices["Pixel 7"],
    viewport: { width: 360, height: 640 },
    baseURL,
  },
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: "npx vite preview --port 4174 --strictPort",
        cwd: "../..",
        url: baseURL,
        reuseExistingServer: true,
      },
});
