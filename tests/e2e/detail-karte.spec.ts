import { expect, type Page, test } from "@playwright/test";
import {
  button,
  focusPosition,
  heading,
  neighbour,
  openApp,
  openPlace,
  sheet,
  tapPin,
} from "./detaildaten";

// Die Karte zur Detailansicht (FR-13, #18): Schwenken, Gruppen, Wischen

test("Beim Öffnen und mit Vor/Zurück schwenkt die Karte, sodass der Ort über dem Sheet steht", async ({
  page,
}) => {
  // MapLibre then pans without animation, so the place stands still at once.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openApp(page);
  // Sinai lies under the half-open sheet unless the map pans and zooms in.
  await openPlace(page, "sinai", "Ereignis sinai");
  // Swiping keeps the map where it is; closing would go back (#20).
  await swipeAndTap(page, await focusPosition(page));
  await expect(heading(page, "Ereignis sinai")).toBeVisible();

  await button(page, "Voriges Ereignis").click();
  await expect(heading(page, "Ereignis drei")).toBeVisible();
  await expect(button(page, "Nächstes Ereignis")).toBeEnabled();
  await button(page, "Zurück zur Liste").click();
  await swipeAndTap(page, await focusPosition(page));
  await expect(heading(page, "Ort mitte")).toBeVisible();
});

test("Ort in einer Gruppe: Die Karte zeigt ihn als eigenen Marker über dem Sheet", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openApp(page, neighbour);
  await openPlace(page, "einzel", "Ereignis einzel");
  await button(page, "Nächstes Ereignis").click();
  await expect(heading(page, "Tarah zieht von Ur nach Haran")).toBeVisible();
  // MapLibre draws the new marker a few frames after its worker; the test cannot see the map.
  // Tapped too early, it would hit the group, which zooms and cannot be retried.
  await page.waitForTimeout(500);
  // Without its own marker the tap would hit the group and zoom instead.
  await tapPin(page, await focusPosition(page));
  await expect(heading(page, "Ort mitte")).toBeVisible();
});

test("Wischen nach unten schließt das Sheet ohne Verlust der Kartenposition", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openApp(page);
  await openPlace(page, "einzel", "Ereignis einzel");
  // The place is still where the detail put it: a tap there opens it again.
  await swipeAndTap(page, await focusPosition(page));
  await expect(heading(page, "Ereignis einzel")).toBeVisible();
});

/** Swipes the sheet shut and taps the place at `point` to open it again. */
async function swipeAndTap(page: Page, point: { x: number; y: number }) {
  await swipeDown(page, page.getByRole("button", { name: /^Bereich/ }));
  await expect(sheet(page)).toHaveAttribute("data-stage", "griff");
  // Retried because Chrome may ignore a tap right after a touch gesture.
  await expect(async () => {
    await tapPin(page, point);
    await expect(sheet(page)).toHaveAttribute("data-stage", "halb", {
      timeout: 500,
    });
  }).toPass({ timeout: 5000 });
}

/** Swipes the sheet down with a finger on the phone, with the mouse on the desktop. */
async function swipeDown(page: Page, grip: ReturnType<Page["getByRole"]>) {
  const { x, y, width } = (await grip.boundingBox())!;
  const from = { x: x + width / 2, y: y + 20 };
  const to = { x: from.x, y: page.viewportSize()!.height - 10 };
  if (!test.info().project.use.hasTouch) {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 20 });
    await page.mouse.up();
    return;
  }
  const cdp = await page.context().newCDPSession(page);
  for (const [type, point] of [
    ["touchStart", from],
    ["touchMove", { x: from.x, y: (from.y + to.y) / 2 }],
    ["touchMove", to],
    ["touchEnd", undefined],
  ] as const) {
    await cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: point ? [point] : [],
    });
  }
}
