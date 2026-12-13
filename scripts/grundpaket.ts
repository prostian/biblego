import type {
  BasePackage,
  EventSummary,
  Place,
} from "../src/data/grundpaket.ts";
import { type BibleRef, formatRef } from "../src/domain/bibelstelle.ts";
import { formatSpan } from "../src/domain/datierung.ts";
import { chronological } from "../src/domain/sortierung.ts";
import type { Dataset } from "./datenpruefung.ts";

interface BookRecord {
  id: string;
  name: { de: string };
  abbr: string;
  canonical_order: number;
}
interface Named {
  name: { de: string };
  common_name?: { de: string };
}
interface PlaceRecord extends Named {
  id: string;
  confidence: Place["confidence"];
  primary_candidate?: string;
  candidates: { id: string; lat: number; lon: number }[];
}
interface EventRecord {
  id: string;
  title: { de: string };
  place_id?: string;
  category: string;
  primary_book: string;
  refs: BibleRef[];
  date: { earliest?: number; latest?: number; precision: string };
}

/** Weicht der Elberfelder-Name deutlich vom gängigen ab, steht dieser in Klammern dahinter (#111). */
const displayName = ({ name, common_name }: Named) =>
  common_name ? `${name.de} (${common_name.de})` : name.de;

const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Der Titel nennt den gängigen Namen in Klammern, nur beim ersten Vorkommen. */
const titleWithCommonNames = (title: string, named: Named[]) =>
  named.reduce((text, record) => {
    const word = `(?<!\\p{L})${escapeRegExp(record.name.de)}(?!\\p{L})`;
    return text.replace(new RegExp(word, "u"), () => displayName(record));
  }, title);

/** Orte mit Koordinate des Hauptkandidaten; Orte ohne Lage bekommen keinen Marker (#19). */
function locatedPlaces(records: PlaceRecord[]): Map<string, Place> {
  const places = new Map<string, Place>();
  for (const record of records) {
    const { id, primary_candidate, candidates, confidence } = record;
    const located = candidates.find(({ id }) => id === primary_candidate);
    if (located) {
      const { lon, lat } = located;
      places.set(id, { id, name: displayName(record), lon, lat, confidence });
    }
  }
  return places;
}

function summary(
  event: EventRecord,
  books: Map<string, BookRecord>,
  named: Named[],
): EventSummary {
  const [ref] = event.refs;
  return {
    id: event.id,
    title: titleWithCommonNames(event.title.de, named),
    place: event.place_id!,
    category: event.category,
    book: event.primary_book,
    ref: formatRef(ref, books.get(ref.book)!.name.de),
    time: formatSpan(event.date),
  };
}

/** Grundpaket (ADR 0001): Ereignisse mit Ort, chronologisch, für Marker und Auswahlliste (#17). */
export function basePackage(dataset: Dataset): BasePackage {
  const bookList = (dataset.books ?? []) as BookRecord[];
  const books = new Map(bookList.map((book) => [book.id, book]));
  const order = Object.fromEntries(
    bookList.map(({ id, canonical_order }) => [id, canonical_order]),
  );
  const placeList = (dataset.places ?? []) as PlaceRecord[];
  const places = locatedPlaces(placeList);
  const named = [...placeList, ...((dataset.persons ?? []) as Named[])].filter(
    ({ common_name }) => common_name,
  );
  const events = chronological((dataset.events ?? []) as EventRecord[], order)
    .filter(({ place_id }) => places.has(place_id ?? ""))
    .map((event) => summary(event, books, named));
  const used = (key: "book" | "place") => new Set(events.map((e) => e[key]));
  return {
    books: Object.fromEntries(
      [...used("book")].map((id) => {
        const { name, abbr } = books.get(id)!;
        return [id, { name: name.de, abbr }];
      }),
    ),
    places: [...used("place")].map((id) => places.get(id)!),
    events,
  };
}
