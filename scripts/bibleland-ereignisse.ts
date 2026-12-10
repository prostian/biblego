/** Ereignisse aus bibleland → events (#56). */
import { liesIn, type BibleRef } from "../src/domain/bibelstelle.ts";
import { anchorOf } from "./ankerpunkte.ts";
import type { Entry } from "./bibleland-bericht.ts";
import { formatRef, toKjv, type Versification } from "./verszaehlung.ts";

interface BiblelandRef {
  bookId: string;
  chapter: number;
  verses?: string;
  endChapter?: number;
}
export interface BiblelandEvent {
  id: string;
  title: string;
  year: number;
  eventType: string;
  ref?: BiblelandRef;
  parallelRefs?: BiblelandRef[];
  placeId: string | null;
  personIds: string[];
  keyVerseRef?: string;
  description: string;
  tags: string[];
}
export interface EventContext {
  hebrew: Versification;
  /** Erzählstrang aus bibleland (Reise) je Ereignis-ID */
  storyOf: Map<string, string>;
  /** canonical_order je Buch-ID */
  bookOrder: Map<string, number>;
}
interface Converted {
  record: {
    id: string;
    refs: BibleRef[];
    primary_book: string;
    story_id: string;
  };
  entry: Entry;
}

const CATEGORY: Record<string, string> = {
  politik: "herrschaft",
  lehre: "verkuendigung",
  prophetie: "verkuendigung",
  reise: "reise",
  schlacht: "schlacht",
  theophanie: "gotteserscheinung",
  wunder: "gotteserscheinung",
  bund: "gotteserscheinung",
  gericht: "gotteserscheinung",
  geburt: "geburt-tod",
  tod: "geburt-tod",
  bau: "gruendung-zerstoerung",
  gruendung: "gruendung-zerstoerung",
};
const URGESCHICHTE = {
  type: "own",
  note: "Ankerpunkt Urgeschichte, symbolisch nach FR-03",
};

function parseRef(ref: BiblelandRef): BibleRef {
  const [from, to] = (ref.verses ?? "").split("-").map(Number);
  return {
    book: ref.bookId,
    chapter: ref.chapter,
    ...(from && { verse_from: from }),
    ...(ref.endChapter && { chapter_to: ref.endChapter }),
    ...(to && { verse_to: to }),
  };
}

/** Stellen in kjv; umgerechnete Stellen werden als Grund genannt. */
function convertRefs(refs: BibleRef[], hebrew: Versification) {
  const converted = refs.map((ref) => toKjv(ref, hebrew));
  const changes = refs.flatMap((ref, i) =>
    converted[i] === ref
      ? []
      : [`${formatRef(ref)} → ${formatRef(converted[i])}`],
  );
  return { refs: converted, changes };
}

function keyVerse(
  event: BiblelandEvent,
  refs: BibleRef[],
  hebrew: Versification,
) {
  const { book, chapter, verse_from = 1 } = refs[0];
  const first = { book, chapter, verse_from };
  if (!event.keyVerseRef) {
    return { keyVerse: first, reason: "Schlüsselvers vorläufig: fehlt" };
  }
  const [id, c, v] = event.keyVerseRef.split(".");
  const original = { book: id, chapter: Number(c), verse_from: Number(v) };
  const converted = toKjv(original, hebrew);
  if (!refs.some((ref) => liesIn(converted, ref))) {
    const reason = `Schlüsselvers vorläufig: ${formatRef(original)} außerhalb der Stellen`;
    return { keyVerse: first, reason };
  }
  const change = `${formatRef(original)} → ${formatRef(converted)}`;
  return {
    keyVerse: converted,
    change: converted === original ? undefined : change,
  };
}

/** Datierung nur über einen Ankerpunkt (Regel A4), sonst undatable. */
function dateOf(event: BiblelandEvent, firstRef: BibleRef) {
  const anchor = anchorOf(firstRef);
  const was = `(bibleland: ${event.year})`;
  if (!anchor) {
    return {
      date: { precision: "undatable" },
      reason: `undatable ${was}`,
    };
  }
  const source = anchor.symbolic
    ? URGESCHICHTE
    : {
        type: "reference",
        title: "Martyrologium Romanum",
        note: `Ankerpunkt ${anchor.name}`,
      };
  const date = {
    earliest: anchor.earliest,
    latest: anchor.latest,
    precision: anchor.symbolic ? "symbolic" : "century",
    sources: [source],
  };
  return { date, reason: `Ankerpunkt ${anchor.name} ${was}` };
}

/** Umgebaute Teile eines Ereignisses und die Gründe dafür. */
function convertParts(
  event: BiblelandEvent,
  ref: BiblelandRef,
  hebrew: Versification,
) {
  const original = [ref, ...(event.parallelRefs ?? [])].map(parseRef);
  const { refs, changes } = convertRefs(original, hebrew);
  const key = keyVerse(event, refs, hebrew);
  if (key.change) changes.push(`Schlüsselvers ${key.change}`);
  const { date, reason } = dateOf(event, refs[0]);
  const letter = /brief/i.test(event.title);
  const reasons = [reason];
  if (changes.length > 0) {
    reasons.push(`Zählung hebräisch → kjv: ${changes.join(", ")}`);
  }
  if (key.reason) reasons.push(key.reason);
  if (!event.placeId) reasons.push("Ort unknown: bibleland ohne Ort");
  if (letter) {
    reasons.push("letter-written: Titel nennt einen Brief");
  }
  return { refs, keyVerse: key.keyVerse, date, letter, reasons };
}

function convertEvent(
  event: BiblelandEvent,
  context: EventContext,
): Converted | Entry {
  if (!event.ref) {
    return { id: event.id, reasons: ["keine Bibelstelle"], discarded: true };
  }
  const parts = convertParts(event, event.ref, context.hebrew);
  const book = parts.refs[0].book;
  const record = {
    id: event.id,
    title: { de: event.title },
    summary: { de: event.description },
    refs: parts.refs,
    key_verse: parts.keyVerse,
    primary_book: book,
    category: CATEGORY[event.eventType],
    kind: parts.letter ? "letter-written" : "narrative",
    date: parts.date,
    ...(event.placeId && { place_id: event.placeId }),
    place_origin: event.placeId ? "explicit" : "unknown",
    story_id: context.storyOf.get(event.id) ?? `${book}-vorlaeufig`,
    ...(event.personIds.length > 0 && { person_ids: event.personIds }),
    ...(event.tags.length > 0 && { tags: event.tags }),
  };
  return { record, entry: { id: event.id, reasons: parts.reasons, book } };
}

/** Erzählreihenfolge (schema/README.md): Buch, Kapitel und Vers der ersten Stelle. */
function narrativeOrder(bookOrder: Map<string, number>) {
  const position = ({ refs: [ref] }: Converted["record"]) =>
    (bookOrder.get(ref.book) ?? 0) * 1e6 +
    ref.chapter * 1e3 +
    (ref.verse_from ?? 1);
  return (a: Converted, b: Converted) =>
    position(a.record) - position(b.record);
}

/** Ereignisse in Erzählreihenfolge; verworfene stehen im Bericht am Ende. */
export function convertEvents(events: BiblelandEvent[], context: EventContext) {
  const results = events.map((event) => convertEvent(event, context));
  const kept = results
    .filter((result): result is Converted => "record" in result)
    .sort(narrativeOrder(context.bookOrder));
  const discarded = results.filter(
    (result): result is Entry => !("record" in result),
  );
  return {
    records: kept.map((result) => result.record),
    entries: [...kept.map((result) => result.entry), ...discarded],
  };
}
