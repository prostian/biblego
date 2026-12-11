import vue from "@vitejs/plugin-vue";
import browserslistToEsbuild from "browserslist-to-esbuild";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [vue()],
  build: {
    target: browserslistToEsbuild(),
    // Spike #64: Prototyp-Seite zusätzlich bauen.
    rolldownOptions: { input: ["index.html", "spike/64/index.html"] },
  },
  test: {
    include: ["src/**/*.test.ts", "scripts/**/*.test.ts"],
    environment: "happy-dom",
  },
});
