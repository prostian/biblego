import { expect, test } from "@playwright/test";

const hint = "BibleGo kann hier nicht starten";

test("mit WebGL2 erscheint die Karte", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Karte" })).toBeVisible();
});

test("ohne WebGL2 erscheint ein deutscher Hinweis statt einer weißen Seite", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, "WebGL2RenderingContext");
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(hint);
  await expect(page.getByText("WebGL 2")).toBeVisible();
});

test("scheitert das Anlegen der Karte, erscheint der Hinweis statt einer leeren Fläche", async ({
  page,
}) => {
  // Like hardware acceleration switched off: WebGL2 exists, but no context can be created.
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...rest: unknown[]
    ) {
      return type === "webgl2" ? null : getContext.call(this, type, ...rest);
    } as typeof getContext;
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(hint);
});
