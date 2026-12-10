import { expect, test } from "vitest";
import { examplesWith } from "./beispieldaten.ts";
import { extractKeyVerses } from "./schluesselverse.ts";

test("extrahiert den Schlüsselvers jedes Ereignisses mit Übersetzung", () => {
  const keyVerses = extractKeyVerses(examplesWith({}));
  expect(Object.keys(keyVerses)).toHaveLength(8);
  expect(keyVerses["turmbau-zu-babel"]).toEqual({
    text: expect.stringMatching(/^Darum gab man ihr den Namen Babel/),
    translation: "elb1905",
  });
});

test.each([
  ["Vers fehlt im Volltext", { book: "gen", chapter: 11, verse_from: 99 }],
  [
    "Zusatz zu Daniel ohne Allioli-Text (#35)",
    { book: "dan", chapter: 13, verse_from: 1, versification: "vulgate" },
  ],
])("%s bricht ab", (_, keyVerse) => {
  const dataset = examplesWith({ "events/0/key_verse": keyVerse });
  expect(() => extractKeyVerses(dataset)).toThrow(/turmbau-zu-babel/);
});
