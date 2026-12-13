import { expect, test } from "vitest";
import { examplesWith } from "./beispieldaten.ts";
import { loadDataset } from "./datenpruefung.ts";
import { detailPackages } from "./detailpaket.ts";
import { basePackage } from "./grundpaket.ts";
import { extractKeyVerses } from "./schluesselverse.ts";

function packagesWith(changes: Record<string, unknown>) {
  const dataset = examplesWith(changes);
  return detailPackages(dataset, extractKeyVerses(dataset));
}

test("ein Paket je Buch mit allen Ereignissen, auch ohne Ort", () => {
  const packages = packagesWith({});
  expect(Object.keys(packages).sort()).toEqual(["2koen", "gen"]);
  expect(Object.keys(packages.gen)).toContain("josef-herrscher-aegypten");
});

test("echte Daten: Ereignisse ohne Ort gehen nicht verloren (FR-14)", () => {
  const dataset = loadDataset("data");
  const events = (dataset.events ?? []) as { id: string }[];
  const kept = Object.values(
    detailPackages(dataset, extractKeyVerses(dataset)),
  ).flatMap(Object.keys);
  const onMap = new Set(basePackage(dataset).events.map(({ id }) => id));
  expect(kept.sort()).toEqual(events.map(({ id }) => id).sort());
  expect(events.filter(({ id }) => !onMap.has(id)).length).toBeGreaterThan(0);
});

test("Schlüsselvers mit Stelle und Übersetzung, Stellen der Handlung, Strang", () => {
  const detail = packagesWith({}).gen["josef-verkauft-dotan"];
  expect(detail).toMatchObject({
    verse: {
      text: expect.stringMatching(/^Als nun die midianitischen Männer/),
      ref: "Genesis 37,28",
      translation: "Elberfelder 1905",
    },
    refs: ["Genesis 37,17–28"],
    confidence: "secure",
    story: { title: "Josefsgeschichte", position: 1, count: 3 },
  });
});

test("Parallelberichte: jede Stelle für sich", () => {
  const detail = packagesWith({
    "events/0/refs": [
      { book: "gen", chapter: 11, verse_from: 1, verse_to: 9 },
      { book: "2koen", chapter: 17, chapter_to: 18 },
    ],
  }).gen["turmbau-zu-babel"];
  expect(detail.refs).toEqual(["Genesis 11,1–9", "2 Könige 17–18"]);
});

test.each([
  [
    { type: "dataset", dataset: "openbible-geocoding", record: "a15257a" },
    "OpenBible.info Bible Geocoding Data, Datensatz a15257a",
  ],
  [
    { type: "reference", title: "Martyrologium Romanum", note: "Ankerpunkt" },
    "Martyrologium Romanum – Ankerpunkt",
  ],
  [{ type: "own", note: "Ankerpunkt" }, "Eigene Festlegung – Ankerpunkt"],
])("Beleg %o als Zeile", (source, text) => {
  const detail = packagesWith({
    "events/1/date/sources": [source],
    "places/0/candidates/0/sources": [source],
  }).gen["terach-auszug-ur"];
  expect(detail.sources).toEqual({ date: [text], place: [text] });
});
