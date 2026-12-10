import { expect, test } from "vitest";
import { errorLocations, examplesWith } from "./beispieldaten.ts";
import { checkRecords } from "./datensatzregeln.ts";

test.each([
  [
    "A11 Vers hinter dem Kapitelende",
    { "events/0/refs/0/verse_to": 40 },
    "events.json#/0/refs/0",
  ],
  [
    "A11 key_verse außerhalb von refs",
    { "events/0/key_verse/chapter": 12 },
    "events.json#/0/key_verse",
  ],
  [
    "A11 key_verse fehlt im Volltext",
    { "events/1/key_verse/verse_from": 99 },
    "events.json#/1/key_verse",
  ],
])("%s ist ein Fehler", (_, changes, location) => {
  expect(errorLocations(examplesWith(changes))).toContain(location);
});

test.each([
  ["Ort", { "events/2/place_id": "dotan" }, "events.json#/2/place_id"],
  [
    "Name nur innerhalb eines Worts („bram“ in „Abram“)",
    { "persons/0/name/de": "bram", "persons/0/aliases": [] },
    "events.json#/1/person_ids/0",
  ],
])("A11 %s nicht in den Stellen ist eine Warnung", (_, changes, location) => {
  const warnings = checkRecords(examplesWith(changes))
    .filter((finding) => finding.warning)
    .map(({ file, path }) => `${file}#${path}`);
  expect(warnings).toContain(location);
});

test("A11 Beispieldaten passen zum Volltext", () => {
  expect(checkRecords(examplesWith({}))).toEqual([]);
});
