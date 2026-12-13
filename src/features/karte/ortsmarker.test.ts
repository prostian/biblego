import { expect, test } from "vitest";
import type { EventSummary, Place } from "../../data/grundpaket";
import { eventsAt, placeMarkers, placesAt } from "./ortsmarker";

const places: Place[] = [
  {
    id: "sichem",
    name: "Sichem",
    lon: 35.28,
    lat: 32.21,
    confidence: "secure",
  },
  {
    id: "babylon",
    name: "Babylon",
    lon: 44.42,
    lat: 32.54,
    confidence: "probable",
  },
  {
    id: "emmaus",
    name: "Emmaus",
    lon: 35.0,
    lat: 31.8,
    confidence: "disputed",
  },
  {
    id: "sychar",
    name: "Sychar",
    lon: 35.28,
    lat: 32.21,
    confidence: "secure",
  },
];

const event = (place: string, category: string, book = "gen") =>
  ({ place, category, book }) as EventSummary;

const events = [
  event("sichem", "reise"),
  event("sichem", "schlacht"),
  event("sichem", "herrschaft", "1koen"),
  event("babylon", "herrschaft", "2koen"),
  event("babylon", "herrschaft", "dan"),
];

test("Ort mit gemischten Kategorien zeigt das neutrale Symbol, mit einheitlicher deren Symbol", () => {
  expect(placeMarkers({ places, events })).toMatchObject([
    { id: "sichem", lon: 35.28, lat: 32.21, count: 3, symbol: "gemischt" },
    { id: "babylon", lon: 44.42, lat: 32.54, count: 2, symbol: "herrschaft" },
  ]);
});

test("nach einem Filter zählt nur, was übrig bleibt", () => {
  const filtered = events.filter(({ book }) => book !== "gen");
  expect(placeMarkers({ places, events: filtered })).toMatchObject([
    { id: "sichem", count: 1, symbol: "herrschaft" },
    { id: "babylon", count: 2, symbol: "herrschaft" },
  ]);
});

test("Orte mit derselben Koordinate teilen sich einen Marker, sonst wäre einer nicht antippbar", () => {
  const withSychar = [...events, event("sychar", "verkuendigung")];
  expect(placeMarkers({ places, events: withSychar })[0]).toEqual({
    id: "sichem",
    lon: 35.28,
    lat: 32.21,
    count: 4,
    symbol: "gemischt",
    confidence: "secure",
  });
  expect(placesAt("sychar", places).map(({ id }) => id)).toEqual([
    "sichem",
    "sychar",
  ]);
});

test("Ereignisse an einer Stelle: auch die des Orts mit derselben Koordinate", () => {
  const withSychar = [...events, event("sychar", "verkuendigung")];
  const here = eventsAt("sychar", { places, events: withSychar });
  expect(here.map(({ place }) => place)).toEqual([
    "sichem",
    "sichem",
    "sichem",
    "sychar",
  ]);
  expect(eventsAt("emmaus", { places, events })).toEqual([]);
});

test("der Marker zeigt die Lage, bei Orten an derselben Stelle die unsicherste (FR-14)", () => {
  const withEmmaus = [...events, event("emmaus", "reise")];
  expect(
    placeMarkers({ places, events: withEmmaus }).map(
      ({ confidence }) => confidence,
    ),
  ).toEqual(["secure", "probable", "disputed"]);
  const sycharDisputed = places.map((place) =>
    place.id === "sychar"
      ? { ...place, confidence: "disputed" as const }
      : place,
  );
  expect(placeMarkers({ places: sycharDisputed, events })[0].confidence).toBe(
    "disputed",
  );
});
