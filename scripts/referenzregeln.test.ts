import { expect, test } from "vitest";
import { errorLocations, examplesWith } from "./beispieldaten.ts";
import { loadDataset, type Node } from "./datenpruefung.ts";

test.each([
  [
    "A2 unbekannter Ort",
    { "events/0/place_id": "atlantis" },
    "events.json#/0/place_id",
  ],
  [
    "A2 unbekannter Erzählstrang",
    { "events/0/story_id": "gibt-es-nicht" },
    "events.json#/0/story_id",
  ],
  [
    "A2 unbekannte Quelle im Beleg",
    { "places/0/candidates/0/sources/0/dataset": "unbekannt" },
    "places.json#/0/candidates/0/sources/0/dataset",
  ],
  [
    "A2 unbekanntes Buch in refs",
    { "events/7/refs/1/book": "xyz" },
    "events.json#/7/refs/1/book",
  ],
])("%s ist ein Fehler", (_, changes, location) => {
  expect(errorLocations(examplesWith(changes))).toContain(location);
});

const haran = (loadDataset("data/examples").places as Node[])[1];

test("A2 doppelte id ist ein Fehler", () => {
  const dataset = examplesWith({ "places/8": { ...haran } });
  expect(errorLocations(dataset)).toEqual(["places.json#/8/id"]);
});

test("namensgleiche Orte mit eigener id sind getrennte Datensätze", () => {
  const dataset = examplesWith({ "places/8": { ...haran, id: "haran-2" } });
  expect(errorLocations(dataset)).toEqual([]);
});
