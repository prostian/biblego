import { expect, test } from "vitest";
import {
  convertEvents,
  type BiblelandEvent,
  type EventContext,
} from "./bibleland-ereignisse.ts";

const event = (fields: Partial<BiblelandEvent>): BiblelandEvent => ({
  id: "ereignis",
  title: "Ereignis",
  year: -1000,
  eventType: "reise",
  ref: { bookId: "ex", chapter: 3, verses: "1-6" },
  placeId: "ort",
  personIds: [],
  description: "Zusammenfassung",
  tags: [],
  keyVerseRef: "ex.3.2",
  ...fields,
});
const context: EventContext = {
  hebrew: new Map([
    ["gen 32,23", { chapter: 32, verse: 22 }],
    ["gen 32,29", { chapter: 32, verse: 28 }],
    ["gen 32,33", { chapter: 32, verse: 32 }],
  ]),
  storyOf: new Map([["auf-reise", "reise"]]),
  bookOrder: new Map([
    ["gen", 1],
    ["ex", 2],
  ]),
};
const convertOne = (fields: Partial<BiblelandEvent>) => {
  const { records, entries } = convertEvents([event(fields)], context);
  return {
    record: records[0] as Record<string, unknown>,
    reasons: entries[0].reasons,
  };
};

test("übernimmt die Felder ins Schema", () => {
  const { record, reasons } = convertOne({
    personIds: ["mose"],
    tags: ["dornbusch"],
  });
  expect(record).toEqual({
    id: "ereignis",
    title: { de: "Ereignis" },
    summary: { de: "Zusammenfassung" },
    refs: [{ book: "ex", chapter: 3, verse_from: 1, verse_to: 6 }],
    key_verse: { book: "ex", chapter: 3, verse_from: 2 },
    primary_book: "ex",
    category: "reise",
    kind: "narrative",
    date: { precision: "undatable" },
    place_id: "ort",
    place_origin: "explicit",
    story_id: "ex-vorlaeufig",
    person_ids: ["mose"],
    tags: ["dornbusch"],
  });
  expect(reasons).toEqual(["undatable (bibleland: -1000)"]);
});

test("Ereignis ohne Bibelstelle wird verworfen", () => {
  const { records, entries } = convertEvents(
    [event({ ref: undefined })],
    context,
  );
  expect(records).toEqual([]);
  expect(entries).toEqual([
    { id: "ereignis", reasons: ["keine Bibelstelle"], discarded: true },
  ]);
});

test("datiert nur über einen Ankerpunkt, mit Beleg", () => {
  const { record, reasons } = convertOne({
    ref: { bookId: "gen", chapter: 12, verses: "1-3" },
    keyVerseRef: "gen.12.1",
  });
  expect(record.date).toEqual({
    earliest: -2100,
    latest: -1901,
    precision: "century",
    sources: [
      {
        type: "reference",
        title: "Martyrologium Romanum",
        note: "Ankerpunkt Abrahamsgeschichte",
      },
    ],
  });
  expect(reasons).toEqual(["Ankerpunkt Abrahamsgeschichte (bibleland: -1000)"]);
});

test("rechnet hebräische Zählung in kjv um und nennt das", () => {
  const { record, reasons } = convertOne({
    ref: { bookId: "gen", chapter: 32, verses: "23-33" },
    keyVerseRef: "gen.32.29",
  });
  expect(record.refs).toEqual([
    { book: "gen", chapter: 32, verse_from: 22, verse_to: 32 },
  ]);
  expect(record.key_verse).toEqual({
    book: "gen",
    chapter: 32,
    verse_from: 28,
  });
  expect(reasons[1]).toBe(
    "Zählung hebräisch → kjv: gen 32,23–33 → gen 32,22–32, Schlüsselvers gen 32,29 → gen 32,28",
  );
});

test.each([
  ["fehlt", undefined, "Schlüsselvers vorläufig: fehlt"],
  [
    "liegt außerhalb",
    "ex.4.1",
    "Schlüsselvers vorläufig: ex 4,1 außerhalb der Stellen",
  ],
])(
  "Schlüsselvers %s: erster Vers der ersten Stelle",
  (_, keyVerseRef, reason) => {
    const { record, reasons } = convertOne({ keyVerseRef });
    expect(record.key_verse).toEqual({ book: "ex", chapter: 3, verse_from: 1 });
    expect(reasons).toContain(reason);
  },
);

test("Brief und Ereignis ohne Ort", () => {
  const { record, reasons } = convertOne({
    title: "Der Römerbrief",
    placeId: null,
  });
  expect(record).toMatchObject({
    kind: "letter-written",
    place_origin: "unknown",
  });
  expect(record).not.toHaveProperty("place_id");
  expect(reasons).toContain("Ort unknown: bibleland ohne Ort");
  expect(reasons).toContain("letter-written: Titel nennt einen Brief");
});

test("Erzählstrang aus der Reise; Reihenfolge nach Buch, Kapitel und Vers", () => {
  const { records, entries } = convertEvents(
    [
      event({ id: "spaeter", ref: { bookId: "ex", chapter: 3, verses: "7" } }),
      event({ id: "auf-reise", ref: { bookId: "ex", chapter: 2 } }),
      event({ id: "frueher", ref: { bookId: "gen", chapter: 50 } }),
    ],
    context,
  );
  expect(records.map(({ id }) => id)).toEqual([
    "frueher",
    "auf-reise",
    "spaeter",
  ]);
  expect(records.map(({ story_id }) => story_id)).toEqual([
    "gen-vorlaeufig",
    "reise",
    "ex-vorlaeufig",
  ]);
  expect(entries.map(({ book }) => book)).toEqual(["gen", "ex", "ex"]);
});
