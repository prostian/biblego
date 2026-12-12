import { expect, test } from "vitest";
import { symbolPlacement } from "../../ui/symbole";
import { badge } from "./markerbild";

test("das Abzeichen mit Anzahl verdeckt das Symbol nicht", () => {
  const { x, y, scale } = symbolPlacement;
  const size = 24 * scale;
  // Nearest point of the symbol's square to the centre of the badge
  const nearestX = Math.min(Math.max(badge.x, x), x + size);
  const nearestY = Math.min(Math.max(badge.y, y), y + size);
  const distance = Math.hypot(badge.x - nearestX, badge.y - nearestY);
  // The border is drawn centred on the circle, half of it lies outside.
  expect(distance).toBeGreaterThan(badge.radius + badge.border / 2);
});
