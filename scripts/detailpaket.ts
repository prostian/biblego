import type { DetailPackage, EventDetail } from "../src/data/detailpaket.ts";
import { type BibleRef, formatRef } from "../src/domain/bibelstelle.ts";
import type { Dataset } from "./datenpruefung.ts";
import type { KeyVerse } from "./schluesselverse.ts";

interface SourceRef {
  type: string;
  ref?: string;
  dataset?: string;
  record?: string;
  title?: string;
  author?: string;
  year?: number;
  page?: string;
  url?: string;
  note?: string;
}
interface EventRecord {
  id: string;
  summary?: { de: string };
  refs: BibleRef[];
  key_verse: BibleRef;
  primary_book: string;
  place_id?: string | null;
  story_id: string;
  date: { sources?: SourceRef[] };
}
interface PlaceRecord {
  id: string;
  confidence: string;
  primary_candidate?: string;
  candidates: { id: string; sources: SourceRef[] }[];
}
interface StoryRecord {
  id: string;
  title: { de: string };
  event_ids: string[];
}

function byId<T extends { id: string }>(records: unknown[] = []) {
  return new Map((records as T[]).map((record) => [record.id, record]));
}

function lookups(dataset: Dataset) {
  const books = byId<{ id: string; name: { de: string } }>(dataset.books);
  const sources = byId<{ id: string; title: string }>(dataset.sources);
  return {
    places: byId<PlaceRecord>(dataset.places),
    stories: byId<StoryRecord>(dataset.stories),
    translations: byId<{ id: string; name: string }>(dataset.translations),
    ref: (ref: BibleRef) => formatRef(ref, books.get(ref.book)!.name.de),
    source: (source: SourceRef) =>
      [citation(source, sources), source.note].filter(Boolean).join(" – "),
  };
}

function citation(source: SourceRef, sources: Map<string, { title: string }>) {
  switch (source.type) {
    case "dataset": {
      const title = sources.get(source.dataset!)?.title;
      return source.record ? `${title}, Datensatz ${source.record}` : title;
    }
    case "reference":
      return [source.title, source.author, source.year, source.page]
        .filter(Boolean)
        .join(", ");
    case "bible":
      return source.ref;
    case "url":
      return source.title ?? source.url;
    default:
      return "Eigene Festlegung";
  }
}

function placeSources({ primary_candidate, candidates }: PlaceRecord) {
  return candidates.find(({ id }) => id === primary_candidate)?.sources ?? [];
}

function eventDetail(
  event: EventRecord,
  keyVerse: KeyVerse,
  data: ReturnType<typeof lookups>,
): EventDetail {
  const place = data.places.get(event.place_id ?? "");
  const story = data.stories.get(event.story_id);
  return {
    summary: event.summary?.de,
    verse: {
      text: keyVerse.text,
      ref: data.ref(event.key_verse),
      translation: data.translations.get(keyVerse.translation)!.name,
    },
    refs: event.refs.map(data.ref),
    confidence: place?.confidence,
    story: story && {
      title: story.title.de,
      position: story.event_ids.indexOf(event.id) + 1,
      count: story.event_ids.length,
    },
    sources: {
      place: place ? placeSources(place).map(data.source) : [],
      date: (event.date.sources ?? []).map(data.source),
    },
  };
}

/** Detailpakete (ADR 0001): je Buch die Angaben der Detailansicht (FR-13, FR-42). */
export function detailPackages(
  dataset: Dataset,
  keyVerses: Record<string, KeyVerse>,
): Record<string, DetailPackage> {
  const data = lookups(dataset);
  const packages: Record<string, DetailPackage> = {};
  for (const event of (dataset.events ?? []) as EventRecord[]) {
    packages[event.primary_book] ??= {};
    packages[event.primary_book][event.id] = eventDetail(
      event,
      keyVerses[event.id],
      data,
    );
  }
  return packages;
}
