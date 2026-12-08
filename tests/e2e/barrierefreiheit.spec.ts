import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("hat keine schweren Barrierefreiheitsfehler", async ({ page }) => {
  await page.goto("/");
  const { violations } = await new AxeBuilder({ page }).analyze();
  const severe = violations.filter(
    (v) => v.impact === "critical" || v.impact === "serious",
  );
  expect(severe).toEqual([]);
});
