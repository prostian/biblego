import { expect, type Page, test } from "@playwright/test";
import { button, heading, openApp, openPlace, sheet } from "./detaildaten";

// Deutsche Pfade, Deep-Links und alte bibleland-Links (FR-15, #20)

const startView = /\/(#karte=.*)?$/;
const hint = (page: Page) => page.getByText("Link nicht gefunden");

test("Ein geteilter Link öffnet die Detailansicht, auch nach dem Neuladen; Zurück klappt das Sheet ein", async ({
  page,
}) => {
  await openApp(page, undefined, "/ereignis/terach");
  const title = heading(page, "Tarah zieht von Ur nach Haran");
  await expect(title).toBeVisible();
  await expect(sheet(page)).toHaveAttribute("data-stage", "halb");
  await page.reload();
  await expect(title).toBeVisible();
  await page.goBack();
  await expect(sheet(page)).toHaveAttribute("data-stage", "griff");
  await expect(page).toHaveURL(startView);
});

test("/ort/<id> zeigt die Liste; ein Ort mit einem Ereignis führt zu dessen Detail", async ({
  page,
}) => {
  await openApp(page, undefined, "/ort/mitte");
  await expect(heading(page, "Ort mitte")).toBeVisible();
  await page.goto("/ort/einzel");
  await expect(heading(page, "Ereignis einzel")).toBeVisible();
  await expect(page).toHaveURL(/\/ereignis\/einzel-1(#karte=.*)?$/);
});

test("Zurück geht Schritt für Schritt: Detail, Liste, Startansicht; die Legende ist ein eigener Schritt", async ({
  page,
}) => {
  await openApp(page);
  await openPlace(page, "mitte", "Ort mitte");
  await expect(page).toHaveURL(/\/ort\/mitte/);
  await page.getByRole("button", { name: /^Ereignis drei/ }).click();
  await expect(page).toHaveURL(/\/ereignis\/mitte-3/);
  await page.goBack();
  await expect(heading(page, "Ort mitte")).toBeVisible();
  await page.goBack();
  await expect(sheet(page)).toHaveAttribute("data-stage", "griff");
  await expect(page).toHaveURL(startView);

  await button(page, "Legende").click();
  await expect(page).toHaveURL(/\/legende/);
  await expect(sheet(page)).toHaveAttribute("data-stage", "halb");
  await page.goBack();
  await expect(sheet(page)).toHaveAttribute("data-stage", "griff");
});

test("Unbekannte IDs führen zur Startansicht mit kurzem Hinweis", async ({
  page,
}) => {
  for (const path of ["/ereignis/gibt-es-nicht", "/ort/gibt-es-nicht"]) {
    await openApp(page, undefined, path);
    await expect(page).toHaveURL(/\/\?unbekannt(#karte=.*)?$/);
    await expect(hint(page)).toBeVisible();
    await expect(sheet(page)).toHaveAttribute("data-stage", "griff");
  }
});

test("Alte und noch nicht gebaute Pfade liefern nie 404, sondern die Startansicht", async ({
  page,
}) => {
  const paths = [
    ["/person/abraham", "/graph", "/graph/person/abraham", "/suche", "/info"],
    // Journeys become narrative strands; those and books come with #51 and #53.
    ["/reise/1", "/erzaehlung/abraham", "/buch/gen", "/buch/gen/3"],
    ["/impressum", "/datenschutz", "/quellen"],
  ].flat();
  for (const path of paths) {
    const response = await page.goto(path);
    expect(response!.status(), path).toBe(200);
    await expect(page).toHaveURL(startView);
    await expect(page.getByRole("region", { name: "Karte" })).toBeVisible();
    await expect(hint(page)).toHaveCount(0);
  }
});
