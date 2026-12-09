import { expect, test } from "vitest";
import { loadDataset, type Dataset } from "./datenpruefung.ts";
import { checkRecords } from "./datensatzregeln.ts";

function examplesWith(changes: Record<string, unknown>): Dataset {
  const dataset = loadDataset("data/examples");
  for (const [path, value] of Object.entries(changes)) {
    const keys = path.split("/");
    const last = keys.pop() as string;
    const parent = keys.reduce<unknown>(
      (node, key) => (node as Record<string, unknown>)[key],
      dataset,
    );
    (parent as Record<string, unknown>)[last] = value;
  }
  return dataset;
}

const century = (earliest: number, latest: number) => ({
  earliest,
  latest,
  precision: "century",
});

test.each([
  [
    "A2 unbekannter Ort",
    { "events/0/place_id": "atlantis" },
    "events.json#/0/place_id",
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
  [
    "A3 earliest nach latest",
    { "events/7/date/earliest": -700 },
    "events.json#/7/date",
  ],
  [
    "A4 Urgeschichte nicht symbolic",
    { "events/0/date/precision": "era" },
    "events.json#/0/date",
  ],
  [
    "A4 Abraham außerhalb −2100 … −1901",
    { "events/2/date": century(-1500, -1401) },
    "events.json#/2/date",
  ],
  [
    "A4 Abraham undatable",
    { "events/2/date": { precision: "undatable" } },
    "events.json#/2/date",
  ],
  [
    "A4 Auszug vollständig vor Abraham",
    {
      "events/3/refs/0": { book: "ex", chapter: 14 },
      "events/3/date": century(-2300, -2201),
    },
    "events.json#/3/date",
  ],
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
  [
    "A6 Ereignis fehlt im Erzählstrang",
    { "stories/3/event_ids": ["josef-bei-potifar"] },
    "events.json#/7/story_id",
  ],
  [
    "A7 umstrittener Ort ohne Fremdbeleg",
    { "places/4/confidence": "disputed" },
    "places.json#/4",
  ],
  [
    "A10 hebräischer Alias",
    { "persons/0/aliases/0": "אברם" },
    "persons.json#/0/aliases/0",
  ],
  [
    "A10 griechischer Buchname",
    { "books/0/alt_names/0": "Γένεσις" },
    "books.json#/0/alt_names/0",
  ],
])("%s ist ein Fehler", (_, changes, location) => {
  const errors = checkRecords(examplesWith(changes)).filter(
    (finding) => !finding.warning,
  );
  expect(errors.map(({ file, path }) => `${file}#${path}`)).toContain(location);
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

test("A7 umstrittener Kandidat mit Datensatz-Beleg ist zulässig", () => {
  expect(
    checkRecords(
      examplesWith({ "places/0/candidates/0/confidence": "disputed" }),
    ),
  ).toEqual([]);
});

test("A9 Koordinate außerhalb des Kartenraums ist eine Warnung", () => {
  expect(
    checkRecords(examplesWith({ "places/0/candidates/0/lat": 55 })),
  ).toEqual([
    {
      file: "places.json",
      path: "/0/candidates/0",
      message: expect.any(String),
      warning: true,
    },
  ]);
});
