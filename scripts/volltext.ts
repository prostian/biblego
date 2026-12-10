import { existsSync, readFileSync } from "node:fs";
import { liesIn, type BibleRef } from "../src/domain/bibelstelle.ts";
import type { Dataset, Node } from "./datenpruefung.ts";

export interface Verse {
  book: string;
  chapter: number;
  verse: number;
  text: string;
}

/** Verse je Buch-ID in Lesereihenfolge. */
export type Fulltext = Map<string, Verse[]>;

export const FULLTEXT_DIR = "data/volltext";

const loaded = new Map<string, Fulltext | undefined>();

/** Eine Zeile je Vers: Buch, Kapitel, Vers, Text – durch Tabulator getrennt. */
export function formatFulltext(verses: Verse[]): string {
  return verses
    .map(({ book, chapter, verse, text }) =>
      [book, chapter, verse, text].join("\t"),
    )
    .join("\n")
    .concat("\n");
}

function parseFulltext(tsv: string): Fulltext {
  const fulltext: Fulltext = new Map();
  for (const line of tsv.split(/\r?\n/).filter(Boolean)) {
    const [book, chapter, verse, text] = line.split("\t");
    const verses = fulltext.get(book) ?? [];
    verses.push({ book, chapter: Number(chapter), verse: Number(verse), text });
    fulltext.set(book, verses);
  }
  return fulltext;
}

/** Volltext einer Übersetzung aus data/volltext/<id>.tsv, falls vorhanden. */
export function loadFulltext(translation: string): Fulltext | undefined {
  if (!loaded.has(translation)) {
    const path = `${FULLTEXT_DIR}/${translation}.tsv`;
    const tsv = existsSync(path) ? readFileSync(path, "utf8") : undefined;
    loaded.set(translation, tsv === undefined ? undefined : parseFulltext(tsv));
  }
  return loaded.get(translation);
}

/** Übersetzung, deren Volltext für eine Stelle gilt; vulgate-Stellen erst ab #35. */
export function translationFinder(
  dataset: Dataset,
): (ref: BibleRef) => string | undefined {
  const books = (dataset.books ?? []) as Node[];
  const translationOf = new Map(
    books.map((book) => [book.id, book.translation as string | undefined]),
  );
  return (ref) =>
    ref.versification === "vulgate" ? undefined : translationOf.get(ref.book);
}

export function versesIn(fulltext: Fulltext, ref: BibleRef): Verse[] {
  return (fulltext.get(ref.book) ?? []).filter(({ book, chapter, verse }) =>
    liesIn({ book, chapter, verse_from: verse }, ref),
  );
}

/** Anfangs- und Endvers einer Stelle, die im Volltext fehlen, z. B. „gen 50,27“. */
export function missingVerses(fulltext: Fulltext, ref: BibleRef): string[] {
  const bounds: [number, number][] = [[ref.chapter, ref.verse_from ?? 1]];
  if (ref.verse_to) bounds.push([ref.chapter_to ?? ref.chapter, ref.verse_to]);
  else if (ref.chapter_to) bounds.push([ref.chapter_to, 1]);
  const verses = fulltext.get(ref.book) ?? [];
  return bounds
    .filter(
      ([c, v]) =>
        !verses.some(({ chapter, verse }) => chapter === c && verse === v),
    )
    .map(([c, v]) => `${ref.book} ${c},${v}`);
}
