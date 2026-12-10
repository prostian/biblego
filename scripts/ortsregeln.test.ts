import { expect, test } from "vitest";
import { errorLocations, examplesWith } from "./beispieldaten.ts";
import { checkRecords } from "./datensatzregeln.ts";

test("A7 umstrittener Ort ohne Fremdbeleg ist ein Fehler", () => {
  expect(
    errorLocations(examplesWith({ "places/4/confidence": "disputed" })),
  ).toContain("places.json#/4");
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
