import { expect, test } from "vitest";
import { errorLocations, examplesWith } from "./beispieldaten.ts";

const century = (earliest: number, latest: number) => ({
  earliest,
  latest,
  precision: "century",
});

test.each([
  [
    "A4 Urgeschichte nicht symbolic",
    { "events/0/date/precision": "era" },
    "events.json#/0/date",
  ],
  [
    "A4 Urgeschichte außerhalb −2200 … −2101",
    { "events/0/date/earliest": -2300 },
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
    "A6 Ereignis fehlt im Erzählstrang",
    { "stories/3/event_ids": ["josef-bei-potifar"] },
    "events.json#/7/story_id",
  ],
])("%s ist ein Fehler", (_, changes, location) => {
  expect(errorLocations(examplesWith(changes))).toContain(location);
});
