import { expect, test } from "vitest";
import {
  assignJourneys,
  buildStories,
  type BiblelandJourney,
} from "./bibleland-reisen.ts";

const journey = (fields: Partial<BiblelandJourney>): BiblelandJourney => ({
  id: "reise",
  title: "Die Reise",
  personIds: [],
  routeCertainty: "mittel",
  legs: [],
  ...fields,
});

test("Reise je Ereignis aus journeyId, sonst aus den Etappen", () => {
  const journeys = [
    journey({ id: "auszug", legs: [{ eventId: "a" }, { eventId: "b" }, {}] }),
    journey({
      id: "feldzug",
      title: "Josuas Feldzüge",
      legs: [{ eventId: "c" }],
    }),
  ];
  const events = [{ id: "a", journeyId: "auszug" }, { id: "b" }, { id: "c" }];
  const { storyOf, entries } = assignJourneys(journeys, events);
  expect([...storyOf]).toEqual([
    ["a", "auszug"],
    ["b", "auszug"],
    ["c", "feldzug"],
  ]);
  expect(entries).toEqual([
    {
      id: "auszug",
      reasons: [
        "Erzählstrang und Route, Verlauf aus den Stationen",
        "1 von 3 Etappen ohne Ereignis entfallen",
        "aus Etappen ergänzt: b",
      ],
    },
    {
      id: "feldzug",
      reasons: [
        "Erzählstrang und Route, Verlauf aus den Stationen",
        "aus Etappen ergänzt: c",
        "campaign: Titel nennt einen Feldzug",
      ],
    },
  ]);
});

const EVENTS = [
  { id: "a", primary_book: "gen", story_id: "gen-vorlaeufig" },
  { id: "b", primary_book: "ex", story_id: "reise" },
  { id: "c", primary_book: "ex", story_id: "ex-vorlaeufig" },
  { id: "d", primary_book: "ex", story_id: "reise" },
];
const BOOK_NAMES = new Map([
  ["gen", "1. Mose"],
  ["ex", "2. Mose"],
]);

test("Reise wird Erzählstrang und Route, Übriges vorläufig je Buch", () => {
  const journeys = [
    journey({ personIds: ["mose"], routeCertainty: "niedrig" }),
    journey({ id: "ohne-ereignis" }),
  ];
  expect(buildStories(journeys, EVENTS, BOOK_NAMES)).toEqual({
    stories: [
      {
        id: "gen-vorlaeufig",
        title: { de: "1. Mose (vorläufig)" },
        kind: "episode",
        event_ids: ["a"],
      },
      {
        id: "reise",
        title: { de: "Die Reise" },
        kind: "journey",
        event_ids: ["b", "d"],
        route_id: "reise",
        person_ids: ["mose"],
      },
      {
        id: "ex-vorlaeufig",
        title: { de: "2. Mose (vorläufig)" },
        kind: "episode",
        event_ids: ["c"],
      },
    ],
    routes: [{ id: "reise", kind: "journey", certainty: "reconstructed" }],
  });
});

test("„hoch“ aus bibleland wird probable und steht im Bericht", () => {
  const paulus = journey({ routeCertainty: "hoch" });
  const { entries } = assignJourneys([paulus], []);
  expect(entries[0].reasons).toContain("probable: bibleland „hoch“ ohne Beleg");
  expect(buildStories([paulus], EVENTS, BOOK_NAMES).routes).toEqual([
    { id: "reise", kind: "journey", certainty: "probable" },
  ]);
});
