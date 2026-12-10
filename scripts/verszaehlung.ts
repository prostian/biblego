/**
 * Umrechnung hebräischer Verszählung in die Zählung der Elberfelder 1905
 * (kjv) mit TVTMS von STEPBible (#56).
 */
import type { BibleRef } from "../src/domain/bibelstelle.ts";

interface Verse {
  chapter: number;
  verse: number;
}
/** kjv-Vers je hebräischem Vers „gen 32,33“; nur Verse, die abweichen. */
export type Versification = Map<string, Verse>;

const VERSE = /^(\w+)\.(\d+):(\d+)$/;

/**
 * Liest die Zeilen „Renumber verse“ der hebräischen Tradition aus dem Abschnitt
 * „Expanded“. Überschriften und geteilte Verse bleiben außen vor, weil
 * bibleland dort keine Stellen hat. `bookIds` ordnet TVTMS-Kürzel („Mic“) den
 * Buch-IDs zu.
 */
export function parseVersification(
  tvtms: string,
  bookIds: Map<string, string>,
): Versification {
  const lines = tvtms.split(/\r?\n/);
  const start = lines.findIndex((l) => l.startsWith("#DataStart(Expanded)"));
  const end = lines.findIndex((l) => l.startsWith("#DataEnd(Expanded)"));
  const hebrew: Versification = new Map();
  for (const line of lines.slice(start, end)) {
    const [type, source, standard, action] = line.split("\t");
    const from = VERSE.exec(source);
    const to = VERSE.exec(standard);
    const isHebrew = type.split("+").includes("Hebrew");
    const book = from && bookIds.get(from[1]);
    if (!book || !to || !isHebrew || action !== "Renumber verse") continue;
    hebrew.set(`${book} ${from[2]},${from[3]}`, {
      chapter: Number(to[2]),
      verse: Number(to[3]),
    });
  }
  return hebrew;
}

/** „gen 32,23–33“, „dan 5,31–6,28“, „ex 7–12“ */
export function formatRef(ref: BibleRef): string {
  const { book, chapter, verse_from, chapter_to, verse_to } = ref;
  const start = `${book} ${chapter}${verse_from ? `,${verse_from}` : ""}`;
  if (chapter_to) {
    return `${start}–${chapter_to}${verse_to ? `,${verse_to}` : ""}`;
  }
  return verse_to ? `${start}–${verse_to}` : start;
}

/**
 * Letzter Vers der Stelle; undefined heißt Kapitelende ohne Umzählung. Liegt
 * am Kapitelende eine Umzählung, ist der höchste umgezählte Vers das Ende:
 * In den Kapiteln, die bibleland betrifft, reicht die Verschiebung bis dorthin.
 */
function lastVerse(ref: BibleRef, hebrew: Versification): number | undefined {
  if (ref.verse_to) return ref.verse_to;
  if (ref.verse_from && !ref.chapter_to) return ref.verse_from;
  const prefix = `${ref.book} ${ref.chapter_to ?? ref.chapter},`;
  const renumbered = [...hebrew.keys()]
    .filter((key) => key.startsWith(prefix))
    .map((key) => Number(key.slice(prefix.length)));
  return renumbered.length > 0 ? Math.max(...renumbered) : undefined;
}

function fromBounds(book: string, from: Verse, to: Verse | undefined) {
  const ref: BibleRef = { book, chapter: from.chapter, verse_from: from.verse };
  if (!to) return ref;
  if (to.chapter !== from.chapter) ref.chapter_to = to.chapter;
  if (to.chapter !== from.chapter || to.verse !== from.verse) {
    ref.verse_to = to.verse;
  }
  return ref;
}

/** Stelle in hebräischer Zählung → kjv; ohne Abweichung unverändert. */
export function toKjv(ref: BibleRef, hebrew: Versification): BibleRef {
  const at = (chapter: number, verse: number): Verse =>
    hebrew.get(`${ref.book} ${chapter},${verse}`) ?? { chapter, verse };
  const startKey = `${ref.book} ${ref.chapter},${ref.verse_from ?? 1}`;
  const lastChapter = ref.chapter_to ?? ref.chapter;
  const endVerse = lastVerse(ref, hebrew);
  const endKey = `${ref.book} ${lastChapter},${endVerse}`;
  if (!hebrew.has(startKey) && !hebrew.has(endKey)) return ref;
  const from = at(ref.chapter, ref.verse_from ?? 1);
  if (endVerse === undefined) {
    return {
      ...fromBounds(ref.book, from, undefined),
      chapter_to: lastChapter,
    };
  }
  return fromBounds(ref.book, from, at(lastChapter, endVerse));
}
