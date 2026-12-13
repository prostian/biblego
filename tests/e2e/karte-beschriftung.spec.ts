import { expect, test, type Page } from "@playwright/test";
import type { GeoJSONSource, Map } from "maplibre-gl";

// FR-17 (#48): Die Karte beschriftet deutsch und nur in lateinischer Schrift. Der Mock-up
// docs/mockups/mockup-overlay-v1.png zeigt den Fehler: hebräische und arabische Namen.

type View = [lng: number, lat: number, zoom: number];

// Mittelmeer und Naher Osten, Zoom 3–8
const views: View[] = [
  [30, 35, 3],
  [22, 37, 4],
  [40, 31, 4],
  [18, 38, 5],
  [33, 33, 5],
  [45, 33, 5],
  [35.2, 31.8, 6],
  [44.4, 32.5, 6],
  [24, 38, 6],
  [35.5, 32.5, 7],
  [31.2, 30.5, 7],
  [36.2, 36.2, 7],
  [35.4, 32.3, 8],
  [33.4, 35.1, 8],
  [44.4, 33.3, 8],
];

const sample = [
  "Israel",
  "Ägypten",
  "Türkei",
  "Griechenland",
  "Libanon",
  "Syrien",
  "Jordanien",
  "Irak",
  "Iran",
  "Saudi-Arabien",
  "Zypern",
];

const nonLatin = /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u;

async function openTestMap(page: Page) {
  await page.goto("http://localhost:5174/tests/e2e/testkarte.html");
  await page.waitForFunction(() => "testMap" in window, null, {
    timeout: 60_000,
  });
  // The 2,000 markers would hide most labels.
  await page.evaluate(() => {
    const map = (window as unknown as { testMap: Map }).testMap;
    map.setLayoutProperty("marker", "visibility", "none");
  });
}

/** Texts of the labels MapLibre has placed in the view, as drawn. */
function labelsAt(page: Page, view: View, layers?: string[]) {
  return page.evaluate(
    async ([[lng, lat, zoom], layers]) => {
      const map = (window as unknown as { testMap: Map }).testMap;
      map.jumpTo({ center: [lng, lat], zoom });
      await map.once("idle");
      return map
        .queryRenderedFeatures({ layers })
        .map((feature) => feature.layer.layout as Record<string, unknown>)
        .filter((layout) => layout?.["text-field"] !== undefined)
        .map((layout) => String(layout["text-field"]));
    },
    [view, layers] as const,
  );
}

test("keine Beschriftung in nichtlateinischer Schrift, Zoom 3–8", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await openTestMap(page);
  const labels = new Set<string>();
  for (const view of views) {
    for (const label of await labelsAt(page, view)) labels.add(label);
  }
  expect(labels.size).toBeGreaterThan(20);
  expect([...labels].filter((label) => nonLatin.test(label))).toEqual([]);
});

test("Stichprobe: Länder mit deutschem Namen aus GISCO", async ({ page }) => {
  test.setTimeout(120_000);
  await openTestMap(page);
  const points = await page.evaluate(async () => {
    const map = (window as unknown as { testMap: Map }).testMap;
    const data = (await map.getSource<GeoJSONSource>("laender")!.getData()) as {
      features: {
        properties: { NAME_GERM: string };
        geometry: { coordinates: [number, number] };
      }[];
    };
    return data.features.map(
      (f) => [f.properties.NAME_GERM, f.geometry.coordinates] as const,
    );
  });
  for (const name of sample) {
    const point = points.find(([country]) => country === name);
    expect(point, name).toBeDefined();
    const labels = await labelsAt(page, [...point![1], 6], ["laendername"]);
    expect(labels, name).toContain(name);
  }
});

// FR-17a (#103): eigene Gewässernamen und Flusslinien im Atlas-Maßstab, Zoom 4–8.
const ownWaters: [View, string[]][] = [
  [
    [30, 30, 4],
    ["Großes Meer (Mittelmeer)", "Rotes Meer", "Nil"],
  ],
  [
    [43, 33.5, 5],
    ["Euphrat", "Hiddekel (Tigris)"],
  ],
  [[31.5, 27.5, 6], ["Nil"]],
  // Ausschnitt der Musterkarte (#60)
  [
    [35.23, 32.26, 7],
    [
      "Großes Meer (Mittelmeer)",
      "See Genezareth",
      "Jordan",
      "Salzmeer (Totes Meer)",
    ],
  ],
  [
    [35.5, 32.5, 8],
    ["Jordan", "See Genezareth"],
  ],
];

test("eigene Gewässernamen und Flusslinien, Zoom 4–8", async ({ page }) => {
  test.setTimeout(120_000);
  await openTestMap(page);
  for (const [view, names] of ownWaters) {
    const labels = await labelsAt(page, view, ["gewaessername-atlas"]);
    expect(labels, String(view)).toEqual(expect.arrayContaining(names));
    const rivers = await page.evaluate(
      () =>
        (window as unknown as { testMap: Map }).testMap.queryRenderedFeatures({
          layers: ["fluss-atlas"],
        }).length,
    );
    expect(rivers, String(view)).toBeGreaterThan(0);
  }
  // Die Basiskarte benennt dieselben Gewässer nicht ein zweites Mal.
  const all = await labelsAt(page, [30, 30, 4]);
  expect(all).not.toContain("Mittelmeer");
});
