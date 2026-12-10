/**
 * Übernimmt die Daten von bibleland nach data/ (FR-54, #56) und gibt den
 * Bericht als Markdown aus.
 * Aufruf: npm run import:bibleland -- <bibleland-ordner> <tvtms-datei>
 * Eingaben: bibleland Commit 3cc120b, TVTMS aus STEPBible-Data Commit 5de0a47
 * und data/ortsdaten/openbible.tsv. TVTMS liegt nicht im Repo, weil STEPBible
 * bittet, keine Kopien zu veröffentlichen.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { formatOpen, formatReport } from "./bibleland-bericht.ts";
import { convertEvents } from "./bibleland-ereignisse.ts";
import { convertPlaces } from "./bibleland-orte.ts";
import { assignJourneys, buildStories } from "./bibleland-reisen.ts";
import { loadDataset } from "./datenpruefung.ts";
import { loadLocations } from "./openbible.ts";
import { parseVersification } from "./verszaehlung.ts";

interface Book {
  id: string;
  name: { de: string };
  canonical_order: number;
}
interface BiblelandPerson {
  id: string;
  name: string;
  aliases: string[];
}

const [dir, tvtmsFile] = process.argv.slice(2);
const read = (file: string) =>
  JSON.parse(readFileSync(`${dir}/src/data/${file}`, "utf8"));
const write = (file: string, records: unknown[]) =>
  writeFileSync(`data/${file}`, `${JSON.stringify(records, null, 2)}\n`);

/** TVTMS schreibt die USFM-Kürzel aus bibleland so: „1SA“ → „1Sa“. */
const tvtmsIds = new Map(
  (read("books.json") as { id: string; usfm: string }[]).map((book) => [
    book.usfm.toLowerCase().replace(/[a-z]/, (c) => c.toUpperCase()),
    book.id,
  ]),
);
const hebrew = parseVersification(readFileSync(tvtmsFile, "utf8"), tvtmsIds);
const books = (loadDataset("data").books ?? []) as Book[];

const journeys = read("journeys.json");
const assigned = assignJourneys(journeys, read("events.json"));
const events = convertEvents(read("events.json"), {
  hebrew,
  storyOf: assigned.storyOf,
  bookOrder: new Map(books.map((book) => [book.id, book.canonical_order])),
});
const places = convertPlaces(
  read("places.json"),
  [...loadLocations().values()].flat(),
);
const { stories, routes } = buildStories(
  journeys,
  events.records,
  new Map(books.map((book) => [book.id, book.name.de])),
);
const persons = (read("persons.json") as BiblelandPerson[]).map(
  ({ id, name, aliases }) => ({
    id,
    name: { de: name },
    ...(aliases.length > 0 && { aliases }),
  }),
);

write("events.json", events.records);
write("places.json", places.records);
write("stories.json", stories);
write("routes.json", routes);
write("persons.json", persons);

const report = formatReport([
  {
    file: "events.json",
    entries: events.entries,
    dropped:
      "year, yearEnd, certainty, section, periodId, relatedEventIds, extrabiblical",
  },
  {
    file: "places.json",
    entries: places.entries,
    dropped:
      "lat/lng (ersetzt durch OpenBible), region, description, greekName",
  },
  {
    file: "journeys.json",
    entries: assigned.entries,
    dropped: "yearStart, yearEnd, colorToken, description, legs ohne eventId",
  },
  {
    file: "persons.json",
    entries: persons.map(({ id }) => ({ id, reasons: [] })),
    dropped:
      "hebrewName, greekName, role, description, relations, primaryRef, birthYear, deathYear, tribe, reignStart, reignEnd",
  },
]);
console.log(`${report}\n\n${formatOpen(events.entries, places.entries)}`);
