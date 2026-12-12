import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { heading, MIDDLE, openPlace } from "./detaildaten";

// Stellenangaben in Auswahlliste und Detailansicht nennen die Bücher wie die
// Einheitsübersetzung (#111). Echte Daten aus dist/: alle Ereignisse aus
// Genesis und 2 Samuel an einem Ort, genug für Abschnitte je Buch.

interface Summary {
  title: string;
  book: string;
}

const base = JSON.parse(readFileSync("dist/data/grundpaket.json", "utf8"));
const selection = (base.events as Summary[]).filter(({ book }) =>
  ["gen", "2sam"].includes(book),
);

test("Auswahlliste und Detailansicht nennen Genesis und 2 Samuel", async ({
  page,
}) => {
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

  const list = page.locator("article");
  await expect(list.locator(".sprungmarken button")).toHaveText([
    "Gen",
    "2 Sam",
  ]);
  await expect(list.locator("h3")).toHaveText(["Genesis", "2 Samuel"]);
  await expect(list.locator(".angabe").first()).toHaveText(/^Genesis \d/);
  await expect(list.locator(".angabe").last()).toHaveText(/^2 Samuel \d/);

  await list.locator("li button").last().click();
  await expect(heading(page, selection.at(-1)!.title)).toBeVisible();
  await expect(page.locator("figcaption")).toHaveText(
    /^2 Samuel \d.*Die ganze Erzählung: 2 Samuel \d/,
  );
});
