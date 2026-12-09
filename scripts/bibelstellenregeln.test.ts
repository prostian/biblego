import { expect, test } from "vitest";
import { errorLocations, examplesWith } from "./beispieldaten.ts";
import { checkRecords } from "./datensatzregeln.ts";

test.each([
  [
    "A5 Kapitel über Buchende",
    { "events/7/refs/0/chapter_to": 26 },
    "events.json#/7/refs/0",
  ],
  [
    "A5 vulgate ohne partial_coverage",
    { "events/7/refs/0/versification": "vulgate" },
    "events.json#/7/refs/0",
  ],
])("%s ist ein Fehler", (_, changes, location) => {
  expect(errorLocations(examplesWith(changes))).toContain(location);
});

test("A5 vulgate im Bereich einer partial_coverage ist zulässig", () => {
  const vulgateRef = {
    book: "dan",
    chapter: 13,
    verse_from: 1,
    verse_to: 5,
    versification: "vulgate",
  };
  expect(checkRecords(examplesWith({ "events/7/refs/1": vulgateRef }))).toEqual(
    [],
  );
});
