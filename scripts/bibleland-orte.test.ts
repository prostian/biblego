import { expect, test } from "vitest";
import {
  convertPlaces,
  nameKey,
  type BiblelandPlace,
} from "./bibleland-orte.ts";

const place = (fields: Partial<BiblelandPlace>): BiblelandPlace => ({
  id: "ort",
  name: "Ort",
  aliases: [],
  lat: 31,
  lng: 35,
  type: "stadt",
  ...fields,
});
/** Lage etwa `km` Kilometer nördlich von 31° N, 35° O. */
const north = (id: string, name: string, km: number) => ({
  id,
  name,
  lat: 31 + km / 111.2,
  lon: 35,
});
const convertOne = (fields: Partial<BiblelandPlace>, locations = LOCATIONS) => {
  const { records, entries } = convertPlaces([place(fields)], locations);
  return {
    record: records[0] as Record<string, unknown>,
    reasons: entries[0].reasons,
  };
};

const LOCATIONS = [
  north("a1", "Elim", 17),
  north("a1", "Elim", 40),
  north("a2", "Philadelphia", 900),
  north("a3", "Bozrah 1", 30),
  north("a4", "Bozrah 2", 5),
  north("a5", "Bozrah 2", 60),
  north("a6", "Rome", 1),
  north("a7", "Ramoth 3", 1),
  north("a8", "Ramoth-gilead", 3),
];

test.each([
  ["Beerscheba", "Beersheba 1"],
  ["Berg Karmel", "Mount Carmel"],
  ["Keïla", "Keilah"],
  ["Lachisch", "Lachish"],
  ["Kolossä", "Colossae"],
])("„%s“ und „%s“ ergeben denselben Schlüssel", (german, english) => {
  expect(nameKey(german)).toBe(nameKey(english));
});

test("eindeutiger Hauptname ordnet auch über 10 km zu, mit der nächsten Lage", () => {
  const { record, reasons } = convertOne({
    name: "Elim",
    locationCertainty: "niedrig",
  });
  expect(record).toMatchObject({
    confidence: "disputed",
    primary_candidate: "openbible",
    candidates: [
      {
        id: "openbible",
        lat: LOCATIONS[0].lat,
        confidence: "disputed",
        sources: [
          { type: "dataset", dataset: "openbible-geocoding", record: "a1" },
        ],
      },
    ],
    external_ids: { openbible: "a1" },
  });
  expect(reasons).toEqual([
    "OpenBible a1 „Elim“, nächste von 2 Lagen, 17,0 km (über 10 km, prüfen)",
  ]);
});

test("ohne Angabe in bibleland wird die Lage probable, auch der Kandidat", () => {
  const { record, reasons } = convertOne({ name: "Rom" });
  expect(record).toMatchObject({
    confidence: "probable",
    candidates: [{ confidence: "probable" }],
  });
  expect(reasons).toEqual([
    "OpenBible a6 „Rome“, 1,0 km",
    "probable: bibleland ohne Angabe",
  ]);
});

test("Alias ordnet nur bis 10 km zu", () => {
  const { record, reasons } = convertOne({
    name: "Rabba",
    aliases: ["Philadelphia"],
  });
  expect(record).toMatchObject({ confidence: "unknown", candidates: [] });
  expect(record).not.toHaveProperty("primary_candidate");
  expect(reasons).toEqual(["unknown: keine OpenBible-Zuordnung"]);
});

test("bei Namensvettern entscheidet die Nähe bis 10 km", () => {
  expect(convertOne({ name: "Bozra" }).record).toMatchObject({
    external_ids: { openbible: "a4" },
  });
  const far = LOCATIONS.filter(({ id }) => id !== "a4");
  expect(convertOne({ name: "Bozra" }, far).record).toMatchObject({
    confidence: "unknown",
  });
});

test("voller Name vor Kurzform, deutscher Name über die Tabelle", () => {
  expect(convertOne({ name: "Ramot in Gilead" }).record).toMatchObject({
    external_ids: { openbible: "a8" },
  });
  expect(convertOne({ name: "Rom" }).record).toMatchObject({
    external_ids: { openbible: "a6" },
  });
});

test("symbolischer Ort wird unknown, Typ und heutiger Name bleiben", () => {
  const { record, reasons } = convertOne({
    name: "Elim",
    type: "wueste",
    locationCertainty: "symbolisch",
    modernName: "Sinai, Ägypten",
  });
  expect(record).toEqual({
    id: "ort",
    name: { de: "Elim" },
    type: "region",
    confidence: "unknown",
    candidates: [],
    modern_name: { de: "Sinai, Ägypten" },
  });
  expect(reasons).toEqual(["unknown: in bibleland symbolisch"]);
});
