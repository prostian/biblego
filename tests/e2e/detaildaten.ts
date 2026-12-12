import { expect, type Page, test } from "@playwright/test";

// Eigenes Grund- und Detailpaket für die Tests der Detailansicht (FR-13, #18).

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

const places = [
  { id: "mitte", name: "Ort mitte", ...MIDDLE },
  { id: "einzel", name: "Ort einzel", lon: MIDDLE.lon - 3, lat: MIDDLE.lat },
  // The southernmost place in the data: maxBounds limits panning there (#18).
  { id: "sinai", name: "Sinai", lon: 33.97, lat: 28.54 },
];

const summary = (id: string, title: string, place: string) => ({
  id,
  title,
  place,
  category: "reise",
  book: "b1",
  ref: "Buch 1",
  time: "nicht datierbar",
});

// Chronological, as in the base package
const events = [
  {
    ...summary("einzel-1", "Ereignis einzel", "einzel"),
    time: "symbolisch 2200–2101 v. Chr.",
  },
  // The two longest key blocks in the data at 360 × 640 (measured in #18)
  summary("terach", "Terach zieht von Ur nach Haran", "mitte"),
  summary("jericho", "Die Mauern Jerichos fallen", "mitte"),
  summary("mitte-3", "Ereignis drei", "mitte"),
  summary("sinai-1", "Ereignis sinai", "sinai"),
];

const detail = (text: string, ref: string, refs: string[]) => ({
  summary: "Kurze Wiedergabe.",
  verse: { text, ref, translation: "Elberfelder 1905" },
  refs,
  confidence: "probable",
  story: { title: "Strang", position: 2, count: 10 },
  sources: { place: ["OpenBible.info, Datensatz a1"], date: [] },
});

const details = {
  "einzel-1": {
    ...detail("Ein Vers.", "Josua 1,1", ["Josua 1", "Richter 2,1–5"]),
    confidence: "disputed",
    sources: {
      place: ["OpenBible.info, Datensatz a1"],
      date: ["Eigene Festlegung – Ankerpunkt Urgeschichte"],
    },
  },
  terach: detail(
    "Und Tarah nahm seinen Sohn Abram und Lot, den Sohn Harans, seines Sohnes Sohn, und Sarai, seine Schwiegertochter, das Weib seines Sohnes Abram; und sie zogen miteinander aus Ur in Chaldäa, um in das Land Kanaan zu gehen; und sie kamen bis Haran und wohnten daselbst.",
    "1. Mose 11,31",
    ["1. Mose 11,31–32"],
  ),
  jericho: detail(
    "Und das Volk erhob ein Geschrei, und sie stießen in die Posaunen. Und es geschah, als das Volk den Schall der Posaunen hörte, und als das Volk ein großes Geschrei erhob, da stürzte die Mauer an ihrer Stelle ein, und das Volk stieg in die Stadt hinein, ein jeder gerade vor sich hin, und sie nahmen die Stadt ein.",
    "Josua 6,20",
    ["Josua 6"],
  ),
  "mitte-3": detail("Ein Vers.", "Josua 7,1", ["Josua 7"]),
  "sinai-1": detail("Ein Vers.", "2. Mose 19,1", ["2. Mose 19"]),
};

/** So close to „mitte“ that both form one group at every zoom of the tests */
export const neighbour = {
  places: [{ id: "nachbar", name: "Ort nachbar", ...MIDDLE, lon: 36.01 }],
  events: [summary("nachbar-1", "Ereignis nachbar", "nachbar")],
};

export const sheet = (page: Page) => page.locator("[data-stage]");

export async function openApp(
  page: Page,
  extra: { places: object[]; events: object[] } = { places: [], events: [] },
) {
  const books = { b1: { name: "Buch 1", abbr: "B1" } };
  await page.route("**/data/grundpaket.json", (route) =>
    route.fulfill({
      json: {
        books,
        places: [...places, ...extra.places],
        events: [...events, ...extra.events],
      },
    }),
  );
  await page.route("**/data/buch/b1.json", (route) =>
    route.fulfill({ json: details }),
  );
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Karte" })).toBeVisible();
  await page.waitForLoadState("networkidle");
}

/** Where the start view shows a place of the test data, above the collapsed sheet. */
export async function startPosition(page: Page, placeId: string) {
  const { lon, lat } = places.find(({ id }) => id === placeId)!;
  const { width } = page.viewportSize()!;
  const { y: top } = (await sheet(page).boundingBox())!;
  // The start view is 18° wide or 17° high, whichever fills the map first.
  const scale = Math.min(
    width / ((18 * Math.PI) / 180),
    top / (mercator(41) - mercator(24)),
  );
  return {
    x: width / 2 + ((lon - MIDDLE.lon) * Math.PI * scale) / 180,
    y: top / 2 - (mercator(lat) - mercator(MIDDLE.lat)) * scale,
  };
}

/** Where the map shows a place it has panned to: in the middle above the sheet. */
export async function focusPosition(page: Page) {
  const { y } = (await sheet(page).boundingBox())!;
  return { x: page.viewportSize()!.width / 2, y: y / 2 };
}

/** Taps a pin with a finger on the phone, clicks it on the desktop. */
export async function tapPin(page: Page, { x, y }: { x: number; y: number }) {
  if (test.info().project.use.hasTouch)
    await page.touchscreen.tap(x, y - PIN_HEAD);
  else await page.mouse.click(x, y - PIN_HEAD);
}

export const heading = (page: Page, name: string) =>
  page.getByRole("heading", { name, exact: true });
export const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

export async function openPlace(page: Page, placeId: string, title: string) {
  const point = await startPosition(page, placeId);
  // Retried until the map has drawn its markers.
  await expect(async () => {
    await tapPin(page, point);
    await expect(heading(page, title)).toBeVisible({ timeout: 500 });
  }).toPass();
  await sheetSettled(page);
}

/** Waits until the sheet has its new height and the map has drawn the panned view. */
async function sheetSettled(page: Page) {
  await page
    .locator(".inhalt")
    .evaluate((content) =>
      Promise.all(content.getAnimations().map(({ finished }) => finished)),
    );
  await page.evaluate(
    () =>
      new Promise((drawn) =>
        requestAnimationFrame(() => requestAnimationFrame(drawn)),
      ),
  );
}
