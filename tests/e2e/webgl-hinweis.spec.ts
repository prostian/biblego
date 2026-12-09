import { expect, test } from "@playwright/test";

test("mit WebGL2 startet die Seite", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("BibleGo");
});

test("ohne WebGL2 erscheint ein deutscher Hinweis statt einer weißen Seite", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, "WebGL2RenderingContext");
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "BibleGo kann hier nicht starten",
  );
  await expect(page.getByText("WebGL 2")).toBeVisible();
});
