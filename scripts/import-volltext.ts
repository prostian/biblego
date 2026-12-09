/**
 * Wandelt die USFM-Dateien von eBible.org in data/volltext/<übersetzung>.tsv um.
 * Aufruf: npm run import:volltext -- <usfm-ordner> <übersetzung>
 * eBible nummeriert die Dateien in kanonischer Reihenfolge; sie werden den
 * Büchern mit dieser Übersetzung in derselben Reihenfolge zugeordnet.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { loadDataset } from "./datenpruefung.ts";
import { FULLTEXT_DIR, formatFulltext, type Verse } from "./volltext.ts";

interface Book {
  id: string;
  canonical_order: number;
  chapters: number;
  translation?: string;
}

const MARKER = /\\[a-z]+\d*\*?/g;

/** Nach „\c n“ bzw. „\v n“ trennen: [vorher, n, Inhalt, n, Inhalt, …]. */
function numbered(text: string, marker: "c" | "v"): [number, string][] {
  const parts = text.split(new RegExp(`\\\\${marker} (\\d+)`));
  const result: [number, string][] = [];
  for (let i = 1; i < parts.length; i += 2) {
    result.push([Number(parts[i]), parts[i + 1]]);
  }
  return result;
}

function usfmVerses(usfm: string, book: Book): Verse[] {
  const chapters = numbered(usfm, "c");
  if (chapters.length > book.chapters) {
    throw new Error(`${book.id}: ${chapters.length} Kapitel in der Quelle`);
  }
  return chapters.flatMap(([chapter, content]) =>
    numbered(content, "v").map(([verse, text]) => ({
      book: book.id,
      chapter,
      verse,
      text: text.replace(MARKER, " ").replace(/\s+/g, " ").trim(),
    })),
  );
}

const [dir, translation] = process.argv.slice(2);
const books = ((loadDataset("data").books ?? []) as Book[])
  .filter((book) => book.translation === translation)
  .sort((a, b) => a.canonical_order - b.canonical_order);
const files = readdirSync(dir)
  .filter((file) => file.endsWith(".usfm"))
  .sort();
if (files.length !== books.length) {
  throw new Error(`${files.length} Dateien, aber ${books.length} Bücher`);
}
const verses = files.flatMap((file, index) =>
  usfmVerses(readFileSync(`${dir}/${file}`, "utf8"), books[index]),
);
writeFileSync(`${FULLTEXT_DIR}/${translation}.tsv`, formatFulltext(verses));
console.log(`${verses.length} Verse nach ${FULLTEXT_DIR}/${translation}.tsv`);
