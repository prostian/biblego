import { expect, type Page, test } from "@playwright/test";

// Grundlayout am Handy und Startansicht (FR-11, #16).
const sheet = (page: Page) => page.locator("[data-stage]");
const grip = (page: Page) => page.getByRole("button", { name: /^Bereich/ });
const credits = (page: Page) => page.locator("#kartenquellen");
const info = (page: Page) => page.getByRole("button", { name: "Legende" });

async function open(page: Page, size?: { width: number; height: number }) {
  if (size) await page.setViewportSize(size);
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Karte" })).toBeVisible();
}

async function box(page: Page, selector: string) {
  return (await page.locator(selector).boundingBox())!;
}

const lineHeight = (page: Page) =>
  credits(page).evaluate((list) =>
    parseFloat(getComputedStyle(list).lineHeight),
  );

const widthWithoutScrolling = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth);

const elementAt = (page: Page, x: number, y: number) =>
  page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName, [x, y]);

/**
 * The grip once the sheet has its new height. Measured earlier, a finger put
 * there lands in the content once the sheet has grown (#110).
 */
async function settledGrip(page: Page) {
  await page
    .locator(".inhalt")
    .evaluate((content) =>
      Promise.allSettled(
        content.getAnimations().map(({ finished }) => finished),
      ),
    );
  return (await grip(page).boundingBox())!;
}

type Point = { x: number; y: number };

/** Swipes with a finger on the phone, drags with the mouse on the desktop. */
async function drag(page: Page, from: Point, to: Point) {
  const steps = 20;
  if (!test.info().project.use.hasTouch) {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps });
    await page.mouse.up();
    return;
  }
  const cdp = await page.context().newCDPSession(page);
  const touch = (
    type: "touchStart" | "touchMove" | "touchEnd",
    point?: Point,
  ) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: point ? [point] : [],
    });
  await touch("touchStart", from);
  for (let step = 1; step <= steps; step++) {
    const share = step / steps;
    await touch("touchMove", {
      x: from.x + (to.x - from.x) * share,
      y: from.y + (to.y - from.y) * share,
    });
  }
  await touch("touchEnd");
}

test("Startansicht: Karte ohne Pop-up, das Sheet zeigt nur seine Kopfleiste", async ({
  page,
}) => {
  await open(page);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(sheet(page)).toHaveAttribute("data-stage", "griff");
  const { height } = page.viewportSize()!;
  expect((await box(page, "[data-stage]")).height).toBeLessThan(height * 0.2);
});

for (const width of [360, 320]) {
  test(`Namensnennung bei ${width} px: eine Zeile, nicht über der Karte; voller Wortlaut in der Legende`, async ({
    page,
  }) => {
    await open(page, { width, height: 640 });
    const oneLine = await lineHeight(page);
    expect((await credits(page).boundingBox())!.height).toBeLessThan(
      oneLine * 1.5,
    );
    await expect(
      page.getByRole("link", { name: /OpenStreetMap/ }),
    ).toHaveAttribute("href", "https://www.openstreetmap.org/copyright");
    // In the sheet's header, i.e. next to the map instead of over it.
    expect((await credits(page).boundingBox())!.y).toBeGreaterThanOrEqual(
      (await box(page, "[data-stage]")).y,
    );
    // The info button opens the legend, which ends with the full credits (#19).
    await info(page).click();
    await expect(sheet(page)).toHaveAttribute("data-stage", "halb");
    const full = page.getByRole("heading", { name: "Quellen der Karte" });
    await full.scrollIntoViewIfNeeded();
    const legend = page.locator(".inhalt");
    for (const name of [/OpenStreetMap/, /Natural Earth/, /Eurostat\/GISCO/])
      await expect(legend.getByRole("link", { name })).toBeVisible();
  });
}

test("bei 320 px kein horizontales Scrollen, Schaltflächen ≥ 44 px mit 8 px Abstand", async ({
  page,
}) => {
  await open(page, { width: 320, height: 568 });
  await grip(page).click();
  expect(await widthWithoutScrolling(page)).toBeLessThanOrEqual(320);
  for (const button of await page.getByRole("button").all()) {
    const { width, height } = (await button.boundingBox())!;
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
  }
  const gripBox = (await grip(page).boundingBox())!;
  const gap = (await info(page).boundingBox())!.y - gripBox.y - gripBox.height;
  expect(gap).toBeGreaterThanOrEqual(8);
});

test("bei 200 % Schriftgröße kein Layout-Bruch", async ({ page }) => {
  await open(page, { width: 360, height: 640 });
  await page.addStyleTag({ content: "html { font-size: 200%; }" });
  await grip(page).click();
  expect(await widthWithoutScrolling(page)).toBeLessThanOrEqual(360);
  expect((await credits(page).boundingBox())!.height).toBeLessThan(
    (await lineHeight(page)) * 1.5,
  );
  await expect(page.getByText("Gotteserscheinung")).toBeVisible();
});

test("Sheet: Antippen und Wischen wechseln die Stufe", async ({ page }) => {
  await open(page);
  const { height } = page.viewportSize()!;
  await grip(page).click();
  await expect(sheet(page)).toHaveAttribute("data-stage", "halb");
  const { x, y, width } = await settledGrip(page);
  const middle = x + width / 2;
  await drag(page, { x: middle, y: y + 20 }, { x: middle, y: height * 0.1 });
  await expect(sheet(page)).toHaveAttribute("data-stage", "voll");
  const top = (await settledGrip(page)).y;
  await drag(page, { x: middle, y: top + 20 }, { x: middle, y: height - 10 });
  await expect(sheet(page)).toHaveAttribute("data-stage", "griff");
});

test("Karte bleibt bei halb geöffnetem Sheet sichtbar und bedienbar", async ({
  page,
}) => {
  await open(page);
  await grip(page).click();
  await page.waitForLoadState("networkidle");
  const { height } = page.viewportSize()!;
  // Half open (55 % content, #18), the sheet leaves almost a third to the map.
  await expect
    .poll(async () => (await box(page, "[data-stage]")).y)
    .toBeGreaterThan(height * 0.25);
  const mapArea = { x: 0, y: 0, width: 200, height: height * 0.25 };
  expect(await elementAt(page, 100, height * 0.2)).toBe("CANVAS");
  const before = await page.screenshot({ clip: mapArea });
  // Sideways: in portrait the map already shows its full height (maxBounds).
  await drag(page, { x: 150, y: height * 0.2 }, { x: 50, y: height * 0.2 });
  await page.waitForLoadState("networkidle");
  expect(await page.screenshot({ clip: mapArea })).not.toEqual(before);
});

test("Querformat: Sheet links, Karte daneben bedienbar, nichts ragt hinaus", async ({
  page,
}) => {
  await open(page, { width: 740, height: 360 });
  for (const stage of ["halb", "voll"]) {
    await grip(page).click();
    await expect(sheet(page)).toHaveAttribute("data-stage", stage);
    await page.waitForTimeout(300); // Übergang der Höhe
    const { y, width, height } = await box(page, "[data-stage]");
    expect(y).toBeGreaterThanOrEqual(0);
    expect(y + height).toBeLessThanOrEqual(360);
    expect(width).toBeLessThan(740 * 0.6);
    expect(await elementAt(page, 600, 180)).toBe("CANVAS");
  }
  expect(await widthWithoutScrolling(page)).toBeLessThanOrEqual(740);
});

// Insets like an iPhone: home indicator below, notch at the side in landscape.
for (const { width, height, insets } of [
  { width: 360, height: 640, insets: { bottom: 34 } },
  { width: 740, height: 360, insets: { left: 47, bottom: 21 } },
]) {
  test(`Safe Areas bei ${width} × ${height}: Kopfleiste frei von Kerbe und Home-Leiste`, async ({
    page,
  }) => {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets });
    await open(page, { width, height });
    const { x, y, height: lineHeight } = (await credits(page).boundingBox())!;
    expect(x).toBeGreaterThanOrEqual(insets.left ?? 0);
    expect(y + lineHeight).toBeLessThanOrEqual(height - insets.bottom);
  });
}
