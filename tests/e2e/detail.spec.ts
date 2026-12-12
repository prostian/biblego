import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import {
  button,
  heading,
  openApp,
  openPlace,
  sheet,
  startPosition,
  tapPin,
} from "./detaildaten";

// Ereignis-Detailansicht (FR-13, #18) mit Bibeltext nach FR-42 (#33)

/** Key verse and whole story end above the lower edge of the half-open sheet. */
async function keyBlockFits(page: Page) {
  await expect(sheet(page)).toHaveAttribute("data-stage", "halb");
  await expect(page.locator("figcaption")).toBeInViewport();
  const caption = (await page.locator("figcaption").boundingBox())!;
  const content = (await page.locator(".inhalt").boundingBox())!;
  expect(caption.y + caption.height).toBeLessThanOrEqual(
    content.y + content.height,
  );
}

test("Ort mit genau einem Ereignis öffnet direkt die Detailansicht, Schließen führt zur Legende", async ({
  page,
}) => {
  await openApp(page);
  await openPlace(page, "einzel", "Ereignis einzel");
  await keyBlockFits(page);
  await expect(page.locator("blockquote")).toHaveText("„Ein Vers.“");
  await expect(page.locator("figcaption")).toHaveText(
    /^Josua 1,1 \(Elberfelder 1905\)\s*Die ganze Erzählung:\s*Josua 1 · Richter 2,1–5$/,
  );
  await expect(button(page, "Zurück zur Liste")).toHaveCount(0);
  await button(page, "Schließen").click();
  await expect(heading(page, "Legende")).toBeVisible();
});

test("Zeit mit Grundlage, symbolisch gekennzeichnet; Ort mit Sicherheitsstufe; Belege einklappbar", async ({
  page,
}) => {
  await openApp(page);
  await openPlace(page, "einzel", "Ereignis einzel");
  const facts = page.locator("dl");
  await expect(facts).toContainText("Ort einzel · Lage umstritten");
  await expect(facts).toContainText("symbolisch 2200–2101 v. Chr.");
  await expect(facts).toContainText(
    "Grundlage: Eigene Festlegung – Ankerpunkt Urgeschichte",
  );
  await expect(facts).toContainText("Strang (2 von 10)");
  const source = page.getByText("OpenBible.info, Datensatz a1");
  await expect(source).toBeHidden();
  await page.getByText("Belege").click();
  await expect(source).toBeVisible();
});

test("Eintrag der Liste öffnet die Detailansicht, Zurück führt zur Liste; die längsten Verse passen ohne Scrollen", async ({
  page,
}) => {
  await openApp(page);
  await openPlace(page, "mitte", "Ort mitte");
  for (const title of [
    "Die Mauern Jerichos fallen",
    "Terach zieht von Ur nach Haran",
  ]) {
    await page.getByRole("button", { name: title }).click();
    await expect(heading(page, title)).toBeVisible();
    await keyBlockFits(page);
    await button(page, "Zurück zur Liste").click();
    await expect(heading(page, "Ort mitte")).toBeVisible();
    await expect(page.getByRole("button", { name: title })).toBeInViewport();
  }
});

test("Vor/Zurück ist am Anfang und Ende der Reihe gesperrt", async ({
  page,
}) => {
  await openApp(page);
  await openPlace(page, "einzel", "Ereignis einzel");
  await expect(button(page, "Voriges Ereignis")).toBeDisabled();
  await button(page, "Nächstes Ereignis").click();
  await expect(heading(page, "Terach zieht von Ur nach Haran")).toBeVisible();
  await expect(button(page, "Voriges Ereignis")).toBeEnabled();
});

test("Teilen kopiert den Deep-Link /ereignis/<id>", async ({
  page,
  context,
  baseURL,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openApp(page);
  await openPlace(page, "einzel", "Ereignis einzel");
  await button(page, "Teilen").click();
  await expect(page.getByRole("status")).toHaveText("Link kopiert");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    `${baseURL}/ereignis/einzel-1`,
  );
});

test("Bibeltext markier- und kopierbar mit Stelle; bei 200 % Schrift kein Layout-Bruch, keine schweren Barrierefreiheitsfehler", async ({
  page,
}) => {
  await openApp(page);
  // Measured before the larger font makes the sheet taller than in the start view.
  const point = await startPosition(page, "einzel");
  await page.addStyleTag({ content: "html { font-size: 200%; }" });
  await expect(async () => {
    await tapPin(page, point);
    await expect(heading(page, "Ereignis einzel")).toBeVisible({
      timeout: 500,
    });
  }).toPass();
  await expect(page.locator("figcaption")).toBeVisible();
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(page.viewportSize()!.width);

  const selected = await page.locator("figure").evaluate((figure) => {
    getSelection()!.selectAllChildren(figure);
    return getSelection()!.toString();
  });
  expect(selected).toMatch(/„Ein Vers\.“\s+Josua 1,1 \(Elberfelder 1905\)/);

  const { violations } = await new AxeBuilder({ page }).analyze();
  const severe = violations.filter(
    (v) => v.impact === "critical" || v.impact === "serious",
  );
  expect(severe).toEqual([]);
});

test("bei 320 px kein horizontales Scrollen, Schaltflächen ≥ 44 px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openApp(page);
  await openPlace(page, "einzel", "Ereignis einzel");
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(320);
  const targets = page.locator("article").locator("button, summary");
  for (const target of await targets.all()) {
    const { width, height } = (await target.boundingBox())!;
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
  }
});
