import { expect, type Page, test } from "@playwright/test";
import { button, heading, openApp, openPlace, sheet } from "./detaildaten";

// ⓘ öffnet und schließt die Legende (Abnahme M1, M-1, #120)

const legend = (page: Page) => heading(page, "Legende");
const info = (page: Page) => button(page, "Legende");

/** Opens the event of „einzel“ and taps the grip until the sheet has `stage`. */
async function openEventAt(page: Page, stage: string) {
  await openApp(page);
  await openPlace(page, "einzel", "Ereignis einzel");
  while ((await sheet(page).getAttribute("data-stage")) !== stage)
    await page.locator(".griff").click();
}

test("Zweiter Tipp auf ⓘ schließt die Legende und zeigt das Ereignis in derselben Stufe", async ({
  page,
}) => {
  await openEventAt(page, "voll");
  await expect(info(page)).toHaveAttribute("aria-pressed", "false");

  await info(page).click();
  await expect(legend(page)).toBeVisible();
  await expect(info(page)).toHaveAttribute("aria-pressed", "true");

  await info(page).click();
  await expect(heading(page, "Ereignis einzel")).toBeVisible();
  await expect(sheet(page)).toHaveAttribute("data-stage", "voll");
  await expect(page).toHaveURL(/\/ereignis\/einzel-1(#karte=.*)?$/);
  await expect(info(page)).toHaveAttribute("aria-pressed", "false");
});

test("Die Zurück-Taste schließt die Legende genauso, auch über einem eingeklappten Ereignis", async ({
  page,
}) => {
  await openEventAt(page, "griff");
  await info(page).click();
  await expect(legend(page)).toBeVisible();
  await expect(sheet(page)).toHaveAttribute("data-stage", "halb");

  await page.goBack();
  await expect(sheet(page)).toHaveAttribute("data-stage", "griff");
  await expect(page).toHaveURL(/\/ereignis\/einzel-1(#karte=.*)?$/);
  await expect(info(page)).toHaveAttribute("aria-pressed", "false");
});

test("Ohne Ereignis führt der zweite Tipp auf ⓘ in den Ruhezustand", async ({
  page,
}) => {
  await openApp(page);
  await info(page).click();
  await expect(legend(page)).toBeVisible();
  await info(page).click();
  await expect(sheet(page)).toHaveAttribute("data-stage", "griff");
  await expect(page).toHaveURL(/\/(#karte=.*)?$/);
});

test("Ein geteilter Link zur Legende: ⓘ schließt sie zur Startansicht", async ({
  page,
}) => {
  await openApp(page, undefined, "/legende");
  await expect(legend(page)).toBeVisible();
  await info(page).click();
  await expect(sheet(page)).toHaveAttribute("data-stage", "griff");
  await expect(page).toHaveURL(/\/(#karte=.*)?$/);
});
