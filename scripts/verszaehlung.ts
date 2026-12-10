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

/** Ende einer Stelle; ohne verse reicht sie bis ans Kapitelende. */
interface Bound {
  chapter: number;
  verse?: number;
}

/**
 * Ende eines hebräischen Kapitels in kjv; undefined, wenn es gleich bleibt.
 * Ist im Kapitel umgezählt, endet es beim höchsten umgezählten Vers: In den
 * Kapiteln, die bibleland betrifft, reicht die Verschiebung bis dorthin.
 * Beginnt das nächste Kapitel schon in diesem (Jona 2,1 → 1,17), endet es davor.
 */
function chapterEnd(book: string, chapter: number, hebrew: Versification) {
  const prefix = `${book} ${chapter},`;
  const renumbered = [...hebrew.keys()]
    .filter((key) => key.startsWith(prefix))
    .map((key) => Number(key.slice(prefix.length)));
  if (renumbered.length > 0) {
    return hebrew.get(`${prefix}${Math.max(...renumbered)}`);
  }
  const next = hebrew.get(`${book} ${chapter + 1},1`);
  return next?.chapter === chapter
    ? { chapter, verse: next.verse - 1 }
    : undefined;
}

function endBound(ref: BibleRef, hebrew: Versification): Bound {
  const chapter = ref.chapter_to ?? ref.chapter;
  const verse = ref.verse_to ?? (ref.chapter_to ? undefined : ref.verse_from);
  if (verse) {
    return hebrew.get(`${ref.book} ${chapter},${verse}`) ?? { chapter, verse };
  }
  return chapterEnd(ref.book, chapter, hebrew) ?? { chapter };
}

/** Neue Stelle aus den Grenzen; ganze Kapitel bleiben ganze Kapitel. */
function fromBounds(original: BibleRef, from: Verse, to: Bound) {
  const { book } = original;
  const chapter_to = to.chapter !== from.chapter ? to.chapter : undefined;
  if (to.verse === undefined && !original.verse_from && from.verse === 1) {
    return { book, chapter: from.chapter, ...(chapter_to && { chapter_to }) };
  }
  const ref: BibleRef = { book, chapter: from.chapter, verse_from: from.verse };
  if (to.verse === undefined) return { ...ref, chapter_to: to.chapter };
  if (chapter_to) ref.chapter_to = chapter_to;
  if (chapter_to || to.verse !== from.verse) ref.verse_to = to.verse;
  return ref;
}

/** Stelle in hebräischer Zählung → kjv; ohne Abweichung unverändert. */
export function toKjv(ref: BibleRef, hebrew: Versification): BibleRef {
  const verse = ref.verse_from ?? 1;
  const from = hebrew.get(`${ref.book} ${ref.chapter},${verse}`) ?? {
    chapter: ref.chapter,
    verse,
  };
  const to = endBound(ref, hebrew);
  const result = fromBounds(ref, from, to);
  return formatRef(result) === formatRef(ref) ? ref : result;
}
