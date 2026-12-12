import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

// Marker, Gruppen und Auswahlliste (FR-12, #17) mit eigenem Grundpaket:
// Die Orte liegen dort, wo die Startansicht sie sicher zeigt.

// Middle of the start view (src/map/karte.ts: 27–45° E, 24–41° N, Web Mercator)
const mercator = (lat: number) =>
  Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const MIDDLE = {
  lon: 36,
  lat:
    (Math.atan(Math.exp((mercator(24) + mercator(41)) / 2)) * 360) / Math.PI -
    90,
};
// The head of a pin lies above the place (docs/design.md, Marker).
const PIN_HEAD = 18;
// Space that a group keeps around its places when zoomed to (src/map/marker.ts)
const MARGIN = 44;

const books = Object.fromEntries(
  Array.from({ length: 10 }, (_, i) => [
    `b${i + 1}`,
    { name: `Buch ${i + 1}`, abbr: `${i + 1}` },
  ]),
);
const categories = ["reise", "schlacht", "herrschaft"];

const place = (id: string, lon = MIDDLE.lon) => ({
  id,
  name: `Ort ${id}`,
  lon,
  lat: MIDDLE.lat,
});
const eventsAt = (placeId: string, count: number) =>
  Array.from({ length: count }, (_, i) => ({
    id: `${placeId}-${i + 1}`,
    title: `Ereignis ${i + 1}`,
    place: placeId,
    category: categories[i % categories.length],
    book: `b${Math.floor((i * 10) / count) + 1}`,
    ref: `Buch 1 ${i + 1}`,
    time: "nicht datierbar",
  }));

const sheet = (page: Page) => page.locator("[data-stage]");
const entries = (page: Page) => page.locator("article li");
const jumpMarks = (page: Page) =>
  page.getByRole("navigation", { name: "Springen zum Buch" });

async function openWith(page: Page, places: object[], events: object[]) {
  await page.route("**/data/grundpaket.json", (route) =>
    route.fulfill({ json: { books, places, events } }),
  );
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Karte" })).toBeVisible();
  await page.waitForLoadState("networkidle");
}

/** Where the start view shows MIDDLE: centred in the map above the sheet. */
async function middle(page: Page) {
  const { y } = (await sheet(page).boundingBox())!;
  return { x: page.viewportSize()!.width / 2, y: y / 2 };
}

/** Taps with a finger on the phone, clicks on the desktop. */
async function tap(page: Page, { x, y }: { x: number; y: number }) {
  if (test.info().project.use.hasTouch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

async function tapPlaceAt(page: Page, point: { x: number; y: number }) {
  // Retried until the map has drawn its markers.
  await expect(async () => {
    await tap(page, { x: point.x, y: point.y - PIN_HEAD });
    await expect(page.locator("article h2")).toBeVisible({ timeout: 500 });
  }).toPass();
}

test("Ort antippen öffnet seine Liste auf halber Höhe, in der Reihenfolge des Grundpakets", async ({
  page,
}) => {
  await openWith(page, [place("mitte")], eventsAt("mitte", 3));
  await tapPlaceAt(page, await middle(page));
  await expect(sheet(page)).toHaveAttribute("data-stage", "halb");
  await expect(page.getByRole("heading", { name: "Ort mitte" })).toBeVisible();
  await expect(page.getByText("3 Ereignisse")).toBeVisible();
  await expect(entries(page)).toHaveText([
    /^Ereignis 1\s*Buch 1 1 · nicht datierbar$/,
    /^Ereignis 2/,
    /^Ereignis 3/,
  ]);
  await expect(jumpMarks(page)).toHaveCount(0);

  await page.getByRole("button", { name: "Liste schließen" }).click();
  await expect(page.getByRole("heading", { name: "Legende" })).toBeVisible();
});

test("Gruppe antippen zoomt auf ihre Orte, statt eine Liste zu öffnen", async ({
  page,
}) => {
  // MapLibre then zooms without animation, so the places stand still at once.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const west = place("west", MIDDLE.lon - 0.05);
  const east = place("ost", MIDDLE.lon + 0.05);
  await openWith(
    page,
    [west, east],
    [...eventsAt("west", 2), ...eventsAt("ost", 3)],
  );
  const group = await middle(page);
  // After the zoom both places lie at the edges of the map, at the group's height.
  const eastPin = {
    x: page.viewportSize()!.width - MARGIN,
    y: group.y - PIN_HEAD,
  };

  // Retried until the map has drawn the group and, after the zoom, the places.
  await expect(async () => {
    await tap(page, group);
    await expect(page.locator("article")).toHaveCount(0);
    await tap(page, eastPin);
    await expect(page.getByRole("heading", { name: "Ort ost" })).toBeVisible({
      timeout: 1000,
    });
  }).toPass();
  await expect(page.getByText("3 Ereignisse")).toBeVisible();
});

test("Ort mit 250 Ereignissen bleibt bedienbar: Abschnitte je Buch mit Sprungmarken", async ({
  page,
}) => {
  await openWith(page, [place("mitte")], eventsAt("mitte", 250));
  await tapPlaceAt(page, await middle(page));
  await expect(page.getByText("250 Ereignisse")).toBeVisible();
  await expect(entries(page)).toHaveCount(250);
  await expect(jumpMarks(page).getByRole("button")).toHaveCount(10);
  // Touch targets (NFR-08), also for abbreviations as short as „1“
  const sizes = await jumpMarks(page)
    .getByRole("button")
    .evaluateAll((buttons: HTMLElement[]) =>
      buttons.map(({ offsetWidth, offsetHeight }) =>
        Math.min(offsetWidth, offsetHeight),
      ),
    );
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(44);

  await jumpMarks(page)
    .getByRole("button", { name: "10", exact: true })
    .click();
  const heading = page.getByRole("heading", { name: "Buch 10" });
  await expect(heading).toBeInViewport();
  const top = (await sheet(page).boundingBox())!.y;
  expect((await heading.boundingBox())!.y).toBeGreaterThan(top);
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test("die geöffnete Liste hat keine schweren Barrierefreiheitsfehler, auch bei 200 % Schrift", async ({
  page,
}) => {
  await openWith(page, [place("mitte")], eventsAt("mitte", 30));
  // Measured before the larger font makes the sheet taller than in the start view.
  const point = await middle(page);
  await page.addStyleTag({ content: "html { font-size: 200%; }" });
  await tapPlaceAt(page, point);
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(page.viewportSize()!.width);
  const { violations } = await new AxeBuilder({ page }).analyze();
  const severe = violations.filter(
    (v) => v.impact === "critical" || v.impact === "serious",
  );
  expect(severe).toEqual([]);
});
