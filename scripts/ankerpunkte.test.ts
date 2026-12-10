import { expect, test } from "vitest";
import { anchorProblem } from "./ankerpunkte.ts";

// Direkt geprüft, weil die Beispieldaten kein 1. Samuel enthalten.
const anointingOfDavid = {
  book: "1sam",
  chapter: 16,
  verse_from: 1,
  verse_to: 13,
};

test("A4 Salbung Davids vollständig vor dem Auszug ist ein Fehler", () => {
  const date = { earliest: -1400, latest: -1301, precision: "century" };
  expect(anchorProblem(anointingOfDavid, date)).toBe(
    "Salbung Davids: Spanne überschneidet nicht -1050 … -951",
  );
});

test("A4 Salbung Davids um 1000 v. Chr. ist richtig", () => {
  const date = { earliest: -1010, latest: -1000, precision: "year" };
  expect(anchorProblem(anointingOfDavid, date)).toBeUndefined();
});
