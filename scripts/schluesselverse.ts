import type { BibleRef } from "../src/domain/bibelstelle.ts";
import type { Dataset } from "./datenpruefung.ts";
import {
  loadFulltext,
  missingVerses,
  translationFinder,
  versesIn,
} from "./volltext.ts";

interface EventRecord {
  id: string;
  key_verse: BibleRef;
}
export interface KeyVerse {
  text: string;
  translation: string;
}

/** Text des Schlüsselverses je Ereignis-ID; fehlt ein Vers, bricht es ab. */
export function extractKeyVerses(dataset: Dataset): Record<string, KeyVerse> {
  const translationOf = translationFinder(dataset);
  const keyVerses: Record<string, KeyVerse> = {};
  const missing: string[] = [];
  for (const { id, key_verse } of (dataset.events ?? []) as EventRecord[]) {
    const translation = translationOf(key_verse);
    const fulltext = translation && loadFulltext(translation);
    if (!translation || !fulltext || missingVerses(fulltext, key_verse)[0]) {
      const { book, chapter, verse_from } = key_verse;
      missing.push(`${id}: ${book} ${chapter},${verse_from ?? 1}`);
      continue;
    }
    const verses = versesIn(fulltext, key_verse);
    keyVerses[id] = { text: verses.map((v) => v.text).join(" "), translation };
  }
  if (missing.length > 0) {
    throw new Error(
      `Schlüsselverse fehlen im Volltext:\n${missing.join("\n")}`,
    );
  }
  return keyVerses;
}
