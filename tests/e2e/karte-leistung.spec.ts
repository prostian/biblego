import { expect, test, type Page } from "@playwright/test";
import type { Map } from "maplibre-gl";

// FR-10 (#15): Die Karte mit 2.000 Markern und 30 Overlay-Flächen bleibt flüssig.
// CPU 4-fach gedrosselt wie Lighthouse (#40), etwa die Mindestklasse Galaxy S10.
// Volles Chromium statt der Headless-Shell, weil nur dieses den Grafikprozessor nutzt.
test.use({ channel: "chromium" });

const moves = [
  [36, 33.5, 6],
  [31, 30, 5],
  [35.2, 31.8, 8],
  [36.5, 34, 5.5],
];

function webglRenderer(page: Page) {
  return page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2")!;
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    return info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  });
}

/** Frames per second while the map pans and zooms through `moves`. */
function measureFps(page: Page) {
  return page.evaluate(async (moves) => {
    const map = (window as unknown as { testMap: Map }).testMap;
    let frames = 0;
    map.on("render", () => frames++);
    const start = performance.now();
    for (const [lng, lat, zoom] of moves) {
      map.easeTo({ center: [lng, lat], zoom, duration: 2000 });
      await map.once("moveend");
    }
    return frames / ((performance.now() - start) / 1000);
  }, moves);
}

test("Karte mit 2.000 Markern und 30 Flächen läuft mit mindestens 30 fps", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto("http://localhost:5174/tests/e2e/karte-leistung.html");
  await page.waitForFunction(() => "testMap" in window, null, {
    timeout: 60_000,
  });
  const renderer = await webglRenderer(page);
  // Without a GPU (CI runners) SwiftShader renders in software; that would measure the runner.
  test.skip(
    renderer.includes("SwiftShader"),
    `ohne Grafikprozessor: ${renderer}`,
  );

  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const fps = await measureFps(page);

  const description = `${fps.toFixed(1)} fps, ${renderer}`;
  test.info().annotations.push({ type: "Messung", description });
  expect(fps).toBeGreaterThanOrEqual(30);
});
