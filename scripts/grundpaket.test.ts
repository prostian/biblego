import { expect, test } from "vitest";
import { examplesWith } from "./beispieldaten.ts";
import { basePackage } from "./grundpaket.ts";

const { books, places, events } = basePackage(examplesWith({}));

test("enthält nur Ereignisse mit Ort, chronologisch sortiert", () => {
  expect(events.map(({ id }) => id)).toEqual([
    "turmbau-zu-babel",
    "terach-auszug-ur",
    "abraham-berufung-haran",
    "abraham-sichem",
    "josef-verkauft-dotan",
    "josef-bei-potifar",
    "fall-samarias",
  ]);
});

test("Ereignis mit Stelle und Zeitspanne als Text", () => {
  expect(events[0]).toEqual({
    id: "turmbau-zu-babel",
    title: "Turmbau zu Babel",
    place: "babel",
    category: "gruendung-zerstoerung",
    book: "gen",
    ref: "Genesis 11,1–9",
    time: "symbolisch 2150–2101 v. Chr.",
  });
});

test("nur Orte und Bücher, die in den Ereignissen vorkommen", () => {
  expect(places.map(({ id }) => id).sort()).toEqual(
    ["aegypten", "babel", "dotan", "haran", "samaria", "sichem", "ur"].sort(),
  );
  expect(places.find(({ id }) => id === "sichem")).toMatchObject({
    name: "Sichem",
    lon: expect.any(Number),
    lat: expect.any(Number),
    confidence: "secure",
  });
  expect(places.find(({ id }) => id === "ur")?.confidence).toBe("probable");
  expect(books).toEqual({
    gen: { name: "Genesis", abbr: "Gen" },
    "2koen": { name: "2 Könige", abbr: "2 Kön" },
  });
});

test("gängiger Name in Klammern hinter Ort und Name im Titel (#111)", () => {
  const withCommonNames = basePackage(
    examplesWith({
      "places/7/common_name": { de: "Babylon" },
      "persons/1/common_name": { de: "Joseph" },
    }),
  );
  expect(withCommonNames.places.find(({ id }) => id === "babel")?.name).toBe(
    "Babel (Babylon)",
  );
  expect(withCommonNames.events.map(({ title }) => title)).toEqual(
    expect.arrayContaining([
      "Turmbau zu Babel (Babylon)",
      "Josef (Joseph) wird in Dotan an Händler verkauft",
      "Josef (Joseph) im Haus Potifars",
    ]),
  );
});
