export interface BibleRef {
  book: string;
  chapter: number;
  verse_from?: number;
  chapter_to?: number;
  verse_to?: number;
  versification?: string;
}

const LAST_VERSE = 999;

const position = (chapter: number, verse: number) => chapter * 1000 + verse;
const start = (ref: BibleRef) => position(ref.chapter, ref.verse_from ?? 1);

/** Ohne verse_to: ganzes Kapitel bzw. bis Kapitelende; nur verse_from: ein Vers. */
function end(ref: BibleRef): number {
  const lastChapter = ref.chapter_to ?? ref.chapter;
  if (ref.verse_to) return position(lastChapter, ref.verse_to);
  if (ref.chapter_to || !ref.verse_from)
    return position(lastChapter, LAST_VERSE);
  return position(ref.chapter, ref.verse_from);
}

export function startsIn(ref: BibleRef, range: BibleRef): boolean {
  return (
    ref.book === range.book &&
    start(range) <= start(ref) &&
    start(ref) <= end(range)
  );
}

export function liesIn(ref: BibleRef, range: BibleRef): boolean {
  return startsIn(ref, range) && end(ref) <= end(range);
}

/** Stellenangabe wie in der Elberfelder Bibel, z. B. „1. Mose 37,12–36“. */
export function formatRef(ref: BibleRef, bookName: string): string {
  const start = ref.verse_from
    ? `${ref.chapter},${ref.verse_from}`
    : ref.chapter;
  const end = [ref.chapter_to, ref.verse_to].filter(Boolean).join(",");
  return end ? `${bookName} ${start}–${end}` : `${bookName} ${start}`;
}
