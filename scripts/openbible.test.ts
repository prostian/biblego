import { expect, test } from "vitest";
import { examplesWith } from "./beispieldaten.ts";
import { formatLocations, openBibleDeviations } from "./openbible.ts";

test("Beispielorte weichen höchstens 10 km von OpenBible ab", () => {
  expect(openBibleDeviations(examplesWith({}))).toEqual([]);
});

test.each([
  [
    "Kandidat 0,1° weiter nördlich",
    { "places/1/candidates/0/lat": 36.965 },
    "haran/harran: 11,2 km von „Haran“",
  ],
  [
    "Namensvetter verwechselt: Babylon in der Offenbarung (Rom)",
    { "places/7/external_ids/openbible": "a3f0756" },
    "babel/babylon-ruinen: 2992,4 km von „Babylon 3“",
  ],
  [
    "unbekannte OpenBible-ID",
    { "places/0/external_ids/openbible": "a000000" },
    "ur: OpenBible-ID a000000 unbekannt",
  ],
  [
    "OpenBible als Beleg ohne OpenBible-ID",
    { "places/2/external_ids": undefined },
    "sichem/tell-balata: OpenBible als Beleg, aber keine OpenBible-ID",
  ],
])("%s wird gemeldet", (_, changes, deviation) => {
  expect(openBibleDeviations(examplesWith(changes))).toEqual([deviation]);
});

test("mehrere Lagen: der nächste OpenBible-Ort zählt", () => {
  const urfa = {
    "places/0/candidates/0/lat": 37.15,
    "places/0/candidates/0/lon": 38.79,
  };
  expect(openBibleDeviations(examplesWith(urfa))).toEqual([]);
});

test("formatLocations schreibt eine Zeile je Lage", () => {
  const location = { id: "a6d9af3", name: "Haran", lat: 36.86, lon: 39.03 };
  expect(formatLocations([location])).toBe("a6d9af3\tHaran\t36.86\t39.03\n");
});
