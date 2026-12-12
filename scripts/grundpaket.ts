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
interface PlaceRecord {
  id: string;
  name: { de: string };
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

/** Orte mit Koordinate des Hauptkandidaten; Orte ohne Lage bekommen keinen Marker (#19). */
function locatedPlaces(records: PlaceRecord[]): Map<string, Place> {
  const places = new Map<string, Place>();
  for (const { id, name, primary_candidate, candidates } of records) {
    const located = candidates.find(({ id }) => id === primary_candidate);
    if (located) {
      places.set(id, { id, name: name.de, lon: located.lon, lat: located.lat });
    }
  }
  return places;
}

function summary(
  event: EventRecord,
  books: Map<string, BookRecord>,
): EventSummary {
  const [ref] = event.refs;
  return {
    id: event.id,
    title: event.title.de,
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
  const places = locatedPlaces((dataset.places ?? []) as PlaceRecord[]);
  const events = chronological((dataset.events ?? []) as EventRecord[], order)
    .filter(({ place_id }) => places.has(place_id ?? ""))
    .map((event) => summary(event, books));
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
