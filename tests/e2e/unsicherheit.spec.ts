import { expect, test } from "@playwright/test";
import { button, heading, openApp, openPlace, sheet } from "./detaildaten";

// Unsicherheit sichtbar machen (FR-14, #19)

test("das Info-Symbol öffnet auch aus der Detailansicht die Legende mit allen Lagen", async ({
  page,
}) => {
  await openApp(page);
  await openPlace(page, "einzel", "Ereignis einzel");
  await button(page, "Legende").click();
  await expect(heading(page, "Legende")).toBeVisible();
  await expect(sheet(page)).toHaveAttribute("data-stage", "halb");
  const states = page.locator(".lage li");
  await expect(states).toHaveText([
    "Lage gesichert",
    "Lage wahrscheinlich",
    "Lage umstritten",
    "Lage unbekannt: kein Marker",
  ]);
  await states.last().scrollIntoViewIfNeeded();
  await expect(states.last()).toBeVisible();
});
