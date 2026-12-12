import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { button, heading, MIDDLE, openPlace, sheet } from "./detaildaten";

// Alle Ereignisse der echten Daten (dist/): Schlüsselvers und Erzählspanne
// passen ohne Scrollen ins halb offene Sheet, nichts steht über (FR-42, NFR-08, #18).

const base = JSON.parse(readFileSync("dist/data/grundpaket.json", "utf8"));

/** All events at one place: one tap lists them all. The place does not change the layout of the detail. */
async function openAllEvents(page: Page) {
  await page.route("**/data/grundpaket.json", (route) =>
    route.fulfill({
      json: {
        ...base,
        places: [{ id: "mitte", name: "Ort mitte", ...MIDDLE }],
        events: base.events.map((event: object) => ({
          ...event,
          place: "mitte",
        })),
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
  test(`bei ${width} × 640 passen Vers und Erzählspanne jedes Ereignisses ins halb offene Sheet`, async ({
    page,
  }) => {
    test.skip(
      test.info().project.name !== "mobil",
      "die Breite setzt der Test selbst",
    );
    test.setTimeout(300_000);
    // The map then jumps instead of panning at every step.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 640 });
    await openAllEvents(page);
    for (const [index, event] of base.events.entries()) {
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
