import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { button, heading, MIDDLE, openPlace, sheet } from "./detaildaten";

// Die längsten Angaben der echten Daten (dist/): Schlüsselvers und Erzählspanne
// passen bei 320 und 360 × 640 ohne Scrollen ins halb offene Sheet, nichts steht
// über (FR-42, NFR-08, #18). Beide Breiten, weil unter 360 px eine kleinere
// Schrift gilt. Die Auswahl hat eine feste Größe, damit die Laufzeit nicht mit
// der Zahl der Ereignisse wächst (#110).

interface Summary {
  id: string;
  title: string;
  book: string;
}
interface Detail {
  verse: { text: string };
  refs: string[];
}

const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const base = read("dist/data/grundpaket.json");
const events: Summary[] = base.events;
const details: Record<string, Detail> = Object.assign(
  {},
  ...[...new Set(events.map(({ book }) => book))].map((book) =>
    read(`dist/data/buch/${book}.json`),
  ),
);

const COUNT = 15;
const longest = (length: (event: Summary) => number) =>
  [...events].sort((a, b) => length(b) - length(a)).slice(0, COUNT);
const chosen = new Set([
  ...longest(({ id }) => details[id].verse.text.length),
  ...longest(({ title }) => title.length),
  ...longest(({ id }) => details[id].refs.join(" · ").length),
]);
// In the order of the base package, as Vor/Zurück steps through them
const selection = events.filter((event) => chosen.has(event));

/** The chosen events at one place: one tap lists them. The place does not change the layout of the detail. */
async function openSelection(page: Page) {
  await page.route("**/data/grundpaket.json", (route) =>
    route.fulfill({
      json: {
        ...base,
        places: [{ id: "mitte", name: "Ort mitte", ...MIDDLE }],
        events: selection.map((event) => ({ ...event, place: "mitte" })),
      },
    }),
  );
  await page.goto("/");
  await openPlace(page, "mitte", "Ort mitte");
  await page.locator("article li button").first().click();
}

/** Pixels by which the key block reaches below the sheet or the page beyond its width */
const overhang = (page: Page) =>
  page.evaluate(() => {
    const content = document.querySelector(".inhalt")!.getBoundingClientRect();
    const caption = document
      .querySelector("figcaption")!
      .getBoundingClientRect();
    const { scrollWidth, clientWidth } = document.documentElement;
    return {
      below: Math.max(0, Math.ceil(caption.bottom - content.bottom)),
      beside: Math.max(0, scrollWidth - clientWidth),
    };
  });

for (const width of [320, 360]) {
  test(`bei ${width} × 640 passen die ${COUNT} längsten Verse, Titel und Erzählangaben ins halb offene Sheet`, async ({
    page,
  }) => {
    test.skip(
      test.info().project.name !== "mobil",
      "die Breite setzt der Test selbst",
    );
    // The map then jumps instead of panning at every step.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 640 });
    await openSelection(page);
    for (const [index, event] of selection.entries()) {
      // Only the layout counts here; real clicks on Vor/Zurück are tested elsewhere.
      // A click would first scroll the bar into view, which doubles the run time.
      if (index > 0)
        await button(page, "Nächstes Ereignis").dispatchEvent("click");
      await expect(sheet(page)).toHaveAttribute("data-stage", "halb");
      await expect(heading(page, event.title)).toBeVisible();
      await expect(page.locator("figcaption")).toBeVisible();
      expect(await overhang(page), event.id).toEqual({ below: 0, beside: 0 });
    }
    await expect(button(page, "Nächstes Ereignis")).toBeDisabled();
  });
}
