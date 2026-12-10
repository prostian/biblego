import { startsIn, type BibleRef } from "../src/domain/bibelstelle.ts";

interface DateSpan {
  earliest?: number;
  latest?: number;
  precision: string;
}
interface Anchor {
  name: string;
  range: BibleRef;
  earliest: number;
  latest: number;
  symbolic: boolean;
}

const ANCHORS: Anchor[] = [
  {
    name: "Urgeschichte",
    range: {
      book: "gen",
      chapter: 1,
      verse_from: 1,
      chapter_to: 11,
      verse_to: 26,
    },
    earliest: -2200,
    latest: -2101,
    symbolic: true,
  },
  {
    name: "Abrahamsgeschichte",
    range: {
      book: "gen",
      chapter: 11,
      verse_from: 27,
      chapter_to: 25,
      verse_to: 11,
    },
    earliest: -2100,
    latest: -1901,
    symbolic: false,
  },
  {
    name: "Auszug aus Ägypten",
    range: {
      book: "ex",
      chapter: 12,
      verse_from: 1,
      chapter_to: 15,
      verse_to: 21,
    },
    earliest: -1300,
    latest: -1201,
    symbolic: false,
  },
  {
    name: "Salbung Davids",
    range: { book: "1sam", chapter: 16, verse_from: 1, verse_to: 13 },
    earliest: -1050,
    latest: -951,
    symbolic: false,
  },
];

/** Undatierbares hat keine Jahre und passt deshalb zu keinem Ankerpunkt. */
function fits(date: DateSpan, anchor: Anchor): boolean {
  const { earliest = NaN, latest = NaN } = date;
  if (anchor.symbolic)
    return anchor.earliest <= earliest && latest <= anchor.latest;
  return earliest <= anchor.latest && anchor.earliest <= latest;
}

/** Ankerpunkt, in dessen Bereich die erste Stelle eines Ereignisses beginnt. */
export function anchorOf(firstRef: BibleRef): Anchor | undefined {
  return ANCHORS.find((anchor) => startsIn(firstRef, anchor.range));
}

/**
 * Regel A4. Die geforderte Reihenfolge der Bereiche folgt aus den Ankerpunkten:
 * Die Zeitfenster liegen nacheinander, und jedes Ereignis muss sein Fenster treffen.
 */
export function anchorProblem(
  firstRef: BibleRef,
  date: DateSpan,
): string | undefined {
  const anchor = anchorOf(firstRef);
  if ((date.precision === "symbolic") !== Boolean(anchor?.symbolic)) {
    return "symbolic ist genau in der Urgeschichte (Gen 1,1–11,26) Pflicht und sonst unzulässig";
  }
  if (!anchor || fits(date, anchor)) return undefined;
  const relation = anchor.symbolic
    ? "liegt nicht innerhalb"
    : "überschneidet nicht";
  return `${anchor.name}: Spanne ${relation} ${anchor.earliest} … ${anchor.latest}`;
}
