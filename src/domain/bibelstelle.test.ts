import { expect, test } from "vitest";
import { formatRef, liesIn, startsIn } from "./bibelstelle.ts";

const urgeschichte = {
  book: "gen",
  chapter: 1,
  verse_from: 1,
  chapter_to: 11,
  verse_to: 26,
};

test.each([
  [{ book: "gen", chapter: 11, verse_from: 26 }, true],
  [{ book: "gen", chapter: 11, verse_from: 27 }, false],
  [{ book: "gen", chapter: 3 }, true],
  [{ book: "ex", chapter: 3 }, false],
])("startsIn(%o, Gen 1,1–11,26) = %s", (ref, expected) => {
  expect(startsIn(ref, urgeschichte)).toBe(expected);
});

test("ganzes Kapitel liegt in einer Spanne über mehrere Kapitel", () => {
  expect(
    liesIn(
      { book: "dan", chapter: 13 },
      { book: "dan", chapter: 13, chapter_to: 14 },
    ),
  ).toBe(true);
});

test("Stelle, die über das Spannenende hinausreicht, liegt nicht darin", () => {
  expect(
    liesIn(
      { book: "gen", chapter: 11, verse_from: 20, verse_to: 32 },
      urgeschichte,
    ),
  ).toBe(false);
});

test("Einzelvers am Spannenende liegt darin", () => {
  expect(
    liesIn({ book: "gen", chapter: 11, verse_from: 26 }, urgeschichte),
  ).toBe(true);
});

test.each([
  [{ chapter: 12 }, "1. Mose 12"],
  [{ chapter: 37, verse_from: 28 }, "1. Mose 37,28"],
  [{ chapter: 37, verse_from: 12, verse_to: 36 }, "1. Mose 37,12–36"],
  [{ chapter: 12, chapter_to: 14 }, "1. Mose 12–14"],
  [
    { chapter: 11, verse_from: 27, chapter_to: 12, verse_to: 9 },
    "1. Mose 11,27–12,9",
  ],
])("formatRef(%o) = %s", (ref, text) => {
  expect(formatRef({ book: "gen", ...ref }, "1. Mose")).toBe(text);
});
