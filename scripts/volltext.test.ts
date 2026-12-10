import { expect, test } from "vitest";
import {
  formatFulltext,
  loadFulltext,
  missingVerses,
  versesIn,
  type Fulltext,
} from "./volltext.ts";

const elb1905 = loadFulltext("elb1905") as Fulltext;

test("Elberfelder 1905: 66 Bücher, 31 102 Verse", () => {
  expect(elb1905.size).toBe(66);
  const verses = [...elb1905.values()].reduce((n, v) => n + v.length, 0);
  expect(verses).toBe(31102);
});

test("ohne Datei gibt es keinen Volltext", () => {
  expect(loadFulltext("gibt-es-nicht")).toBeUndefined();
});

test("versesIn liefert die Verse einer Spanne", () => {
  const verses = versesIn(elb1905, {
    book: "gen",
    chapter: 1,
    verse_from: 1,
    verse_to: 3,
  });
  expect(verses.map((v) => v.verse)).toEqual([1, 2, 3]);
  expect(verses[0].text).toBe("Im Anfang schuf Gott die Himmel und die Erde.");
});

test.each([
  [{ book: "gen", chapter: 50, verse_from: 26 }, []],
  [{ book: "gen", chapter: 50, verse_from: 27 }, ["gen 50,27"]],
  [{ book: "gen", chapter: 51 }, ["gen 51,1"]],
  [{ book: "joel", chapter: 2, verse_from: 28, verse_to: 32 }, []],
  [{ book: "joel", chapter: 3, chapter_to: 4 }, ["joel 4,1"]],
])("missingVerses(%o) = %o", (ref, missing) => {
  expect(missingVerses(elb1905, ref)).toEqual(missing);
});

test("formatFulltext schreibt eine Zeile je Vers", () => {
  const tsv = formatFulltext([
    { book: "gen", chapter: 1, verse: 1, text: "Im Anfang" },
  ]);
  expect(tsv).toBe("gen\t1\t1\tIm Anfang\n");
});
