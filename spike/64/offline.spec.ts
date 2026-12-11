// Spike #64: Karte laden und ansehen, Netz aus, neu laden. Gesehene Ausschnitte
// müssen erscheinen, ein ungesehener nicht. Misst den Speicher einer Sitzung.
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";

type View = { name: string; center: [number, number]; zoom: number };
type Status = {
  entries: number;
  bytes: number;
  usage: number;
  tileErrors: number;
  swReadyMs: number;
  lastError: string;
};

const session: View[] = [
  { name: "Übersicht", center: [35.2, 31.8], zoom: 5 },
  { name: "Jerusalem", center: [35.23, 31.78], zoom: 7 },
  { name: "Jerusalem", center: [35.23, 31.78], zoom: 9 },
  { name: "Jericho", center: [35.45, 31.86], zoom: 9 },
  { name: "See Genezareth", center: [35.58, 32.82], zoom: 9 },
  { name: "Damaskus", center: [36.3, 33.51], zoom: 8 },
  { name: "Nildelta", center: [31.2, 30.6], zoom: 6 },
];
const unseen: View = { name: "Zypern", center: [33.4, 35.1], zoom: 9 };
const shots = process.env.SHOTS ?? "test-results";

function show(page: Page, view: View): Promise<Status> {
  return page.evaluate(async ({ center, zoom }) => {
    const w = window as unknown as {
      spikeMap: {
        once(e: string, f: () => void): void;
        jumpTo(o: object): void;
        triggerRepaint(): void;
      };
      spikeMeasure(): Promise<Status>;
    };
    const idle = new Promise<void>((resolve) =>
      w.spikeMap.once("idle", resolve),
    );
    w.spikeMap.jumpTo({ center, zoom });
    w.spikeMap.triggerRepaint();
    await idle;
    return w.spikeMeasure();
  }, view);
}

function renderedLand(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      (
        window as unknown as {
          spikeMap: { queryRenderedFeatures(o: object): unknown[] };
        }
      ).spikeMap.queryRenderedFeatures({ layers: ["land"] }).length,
  );
}

// Gespeicherte Spannen, für die Umrechnung auf earth + water (gefiltert.mjs).
function cachedRanges(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const ranges: string[] = [];
    for (const name of await caches.keys()) {
      if (!name.startsWith("karte ")) continue;
      const keys = await (await caches.open(name)).keys();
      ranges.push(
        ...keys.map((key) => new URL(key.url).searchParams.get("bereich")!),
      );
    }
    return ranges;
  });
}

const mb = (bytes: number) => (bytes / 1e6).toFixed(2);

test("gesehene Ausschnitte erscheinen ohne Netz", async ({ page, context }) => {
  await page.goto("/spike/64/");
  await page.waitForFunction(() => "spikeMeasure" in window);
  const swReadyMs = await page.evaluate(
    () => (window as unknown as { spikeStatus: Status }).spikeStatus.swReadyMs,
  );
  console.log(
    `Erster Besuch: Service Worker steuert die Seite nach ${swReadyMs} ms`,
  );
  for (const view of session) {
    const s = await show(page, view);
    console.log(
      `${view.name} z${view.zoom}: ${s.entries} Spannen, ${mb(s.bytes)} MB, Seite ${mb(s.usage)} MB`,
    );
    expect(s.tileErrors).toBe(0);
  }
  await page.screenshot({ path: `${shots}/1-online.png` });
  writeFileSync(
    `${shots}/spannen.json`,
    JSON.stringify(await cachedRanges(page)),
  );

  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => "spikeMeasure" in window);
  for (const view of session) {
    const s = await show(page, view);
    expect(s.tileErrors, view.name).toBe(0);
    expect(await renderedLand(page), view.name).toBeGreaterThan(0);
    if (view.name === "See Genezareth")
      await page.screenshot({ path: `${shots}/2-offline-gesehen.png` });
  }

  const s = await show(page, unseen);
  console.log(
    `${unseen.name} z${unseen.zoom} offline: ${s.tileErrors} Kachelfehler`,
  );
  expect(s.tileErrors).toBeGreaterThan(0);
  await page.screenshot({ path: `${shots}/3-offline-ungesehen.png` });
});

// IONOS bildet den ETag aus Größe und Änderungszeit; jedes Deployment ändert
// ihn, auch bei gleichem Inhalt. Hier liefert der Test die Kartendatei selbst
// aus und wechselt den ETag wie ein Deployment.
async function serveMapFile(
  context: BrowserContext,
  etag: () => string,
): Promise<void> {
  const file = readFileSync("dist/karten/spike-64.pmtiles");
  await context.route("**/karten/*.pmtiles", (route) => {
    const [from, to] = route
      .request()
      .headers()
      ["range"].replace("bytes=", "")
      .split("-")
      .map(Number);
    const end = Math.min(to, file.length - 1);
    return route.fulfill({
      status: 206,
      headers: {
        "Content-Range": `bytes ${from}-${end}/${file.length}`,
        ETag: etag(),
      },
      body: file.subarray(from, end + 1),
    });
  });
}

test("nach einem Deployment mit neuem ETag lädt die Karte weiter", async ({
  page,
  context,
}) => {
  test.skip(
    !!process.env.BASE_URL,
    "nur lokal: der Test liefert die Kartendatei selbst aus",
  );
  let deployment = 1;
  await serveMapFile(context, () => `"deployment-${deployment}"`);
  await page.goto("/spike/64/");
  await page.waitForFunction(() => "spikeMeasure" in window);
  await show(page, session[2]);

  deployment = 2;
  await page.reload();
  await page.waitForFunction(() => "spikeMeasure" in window);
  await show(page, session[2]);
  const s = await show(page, unseen);
  console.log(
    `Nach Deployment, ${unseen.name} z${unseen.zoom}: ${s.tileErrors} Kachelfehler ${s.lastError}`,
  );
  expect(s.tileErrors).toBe(0);
});

test("ein neuer Stand der Kartendatei löscht die Spannen des alten", async ({
  page,
  context,
}) => {
  test.skip(
    !!process.env.BASE_URL,
    "nur lokal: der Test liefert die Kartendatei selbst aus",
  );
  await serveMapFile(context, () => `"1"`);
  await page.goto("/spike/64/");
  await page.waitForFunction(() => "spikeMeasure" in window);
  await show(page, session[2]);

  await page.goto("/spike/64/?karte=spike-64-neu.pmtiles");
  await page.waitForFunction(() => "spikeMeasure" in window);
  await show(page, session[2]);
  const mapCaches = await page.evaluate(async () =>
    (await caches.keys()).filter((name) => name.startsWith("karte ")),
  );
  expect(mapCaches).toEqual(["karte /karten/spike-64-neu.pmtiles"]);
});
