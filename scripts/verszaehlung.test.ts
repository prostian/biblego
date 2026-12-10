import { expect, test } from "vitest";
import { formatRef, parseVersification, toKjv } from "./verszaehlung.ts";

/** Spalten SourceType, SourceRef, StandardRef, Action; danach weitere. */
const row = (...cells: string[]) => [...cells, "Opt."].join("\t");

/** Ausschnitt aus TVTMS: Kopf, Abschnitt „Expanded“ und Zeilen davor und danach. */
const TVTMS = [
  row("Hebrew", "Mal.3:20", "Mal.4:2", "Renumber verse"),
  "#DataStart(Expanded)",
  "SourceType\tSourceRef\tStandardRef\tAction",
  row("Eng-KJV+Latin", "Mal.4:1", "Mal.4:1", "Keep verse"),
  row("Hebrew", "Mal.3:19", "Mal.4:1", "Renumber verse"),
  row("Hebrew", "Mal.3:24", "Mal.4:6", "Renumber verse"),
  row("Hebrew+Greek", "Dan.6:1", "Dan.5:31", "Renumber verse"),
  row("Hebrew+Greek", "Dan.6:2", "Dan.6:1", "Renumber verse"),
  row("Hebrew+Greek", "Dan.6:29", "Dan.6:28", "Renumber verse"),
  row("Greek", "Dan.3:24", "Dan.3:91", "Renumber verse"),
  row("Hebrew", "Psa.3:1", "Psa.3:Title", "Renumber title"),
  row("Hebrew", "Gen.32:23", "Gen.32:22", "Renumber verse"),
  row("Hebrew", "Gen.32:33", "Gen.32:32", "Renumber verse"),
  row("Hebrew", "Jon.2:1", "Jon.1:17", "Renumber verse"),
  "#DataEnd(Expanded)",
  row("Hebrew", "Dan.6:3", "Dan.6:2", "Renumber verse"),
].join("\n");
const BOOKS = new Map([
  ["Gen", "gen"],
  ["Dan", "dan"],
  ["Mal", "mal"],
  ["Psa", "ps"],
  ["Jon", "jona"],
]);
const hebrew = parseVersification(TVTMS, BOOKS);

test("liest nur hebräische Umzählungen aus dem Abschnitt Expanded", () => {
  expect([...hebrew.keys()]).toEqual([
    "mal 3,19",
    "mal 3,24",
    "dan 6,1",
    "dan 6,2",
    "dan 6,29",
    "gen 32,23",
    "gen 32,33",
    "jona 2,1",
  ]);
  expect(hebrew.get("mal 3,19")).toEqual({ chapter: 4, verse: 1 });
});

test.each([
  [
    "Versspanne",
    { book: "gen", chapter: 32, verse_from: 23, verse_to: 33 },
    "gen 32,22–32",
  ],
  ["Einzelvers", { book: "gen", chapter: 32, verse_from: 23 }, "gen 32,22"],
  [
    "Kapitel über die Kapitelgrenze",
    { book: "dan", chapter: 6 },
    "dan 5,31–6,28",
  ],
  ["Kapitel mit verschobenem Ende", { book: "mal", chapter: 3 }, "mal 3,1–4,6"],
  [
    "Kapitel, in dem das nächste beginnt",
    { book: "jona", chapter: 1 },
    "jona 1,1–16",
  ],
])("%s wird umgerechnet", (_, ref, expected) => {
  expect(formatRef(toKjv(ref, hebrew))).toBe(expected);
});

test.each([
  ["Kapitel ohne Umzählung", { book: "gen", chapter: 1 }],
  ["Kapitelfolge ohne Umzählung", { book: "dan", chapter: 1, chapter_to: 2 }],
  [
    "Versspanne ohne Umzählung",
    { book: "mal", chapter: 3, verse_from: 1, verse_to: 5 },
  ],
])("%s bleibt unverändert", (_, ref) => {
  expect(toKjv(ref, hebrew)).toBe(ref);
});
