import { expect, test } from "vitest";
import { errorLocations, examplesWith } from "./beispieldaten.ts";

test.each([
  [
    "A3 earliest nach latest",
    { "events/7/date/earliest": -700 },
    "events.json#/7/date",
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
  expect(errorLocations(examplesWith(changes))).toContain(location);
});
