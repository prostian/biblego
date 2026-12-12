import { expect, test } from "vitest";
import { chronological } from "./sortierung";

const order = { gen: 1, rut: 8, "1sam": 9, mi: 33, mt: 40, lk: 42 };

const event = (
  id: string,
  [book, chapter, verse]: [string, number, number?],
  earliest?: number,
) => ({
  id,
  primary_book: book,
  refs: [{ book, chapter, verse_from: verse }],
  date: { earliest },
});

const ids = (events: { id: string }[]) => events.map(({ id }) => id);

test("datierte Ereignisse nach earliest, bei Gleichstand in Erzählreihenfolge", () => {
  const events = [
    event("auszug", ["gen", 50], -1300),
    event("berufung", ["gen", 12, 1], -2100),
    event("schoepfung", ["gen", 1, 1], -2200),
    event("bund", ["gen", 15], -2100),
  ];
  expect(ids(chronological(events, order))).toEqual([
    "schoepfung",
    "berufung",
    "bund",
    "auszug",
  ]);
});

test("nicht datierbare Ereignisse stehen hinter dem letzten datierten davor in der Erzählung (Bethlehem)", () => {
  const events = [
    event("geburt-jesu", ["lk", 2, 1]),
    event("magier", ["mt", 2, 1]),
    event("micha", ["mi", 5, 1]),
    event("salbung-davids", ["1sam", 16, 1], -1050),
    event("rut-boas", ["rut", 2, 1]),
    event("auszug", ["gen", 50, 1], -1300),
    event("rahels-tod", ["gen", 35, 16]),
    event("berufung", ["gen", 12, 1], -2100),
  ];
  expect(ids(chronological(events, order))).toEqual([
    "berufung",
    "rahels-tod",
    "auszug",
    "rut-boas",
    "salbung-davids",
    "micha",
    "magier",
    "geburt-jesu",
  ]);
});

test("ohne datiertes Ereignis davor gilt die Erzählreihenfolge", () => {
  const events = [event("b", ["mt", 2]), event("a", ["gen", 1])];
  expect(ids(chronological(events, order))).toEqual(["a", "b"]);
});
