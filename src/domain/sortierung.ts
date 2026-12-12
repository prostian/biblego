import type { BibleRef } from "./bibelstelle";

interface Sortable {
  primary_book: string;
  refs: BibleRef[];
  date: { earliest?: number };
}

/** Book id → canonical_order from data/books.json */
type CanonicalOrder = Record<string, number>;

const byNarrative = (order: CanonicalOrder) => (a: Sortable, b: Sortable) =>
  order[a.primary_book] - order[b.primary_book] ||
  a.refs[0].chapter - b.refs[0].chapter ||
  (a.refs[0].verse_from ?? 1) - (b.refs[0].verse_from ?? 1);

/**
 * Chronologisch nach `date.earliest`, bei Gleichstand in Erzählreihenfolge
 * (schema/README.md). Ein nicht datierbares Ereignis steht hinter dem letzten
 * datierten Ereignis, das ihm in der Erzählreihenfolge vorausgeht (#17).
 */
export function chronological<T extends Sortable>(
  events: T[],
  order: CanonicalOrder,
): T[] {
  const narrative = [...events].sort(byNarrative(order));
  const sortYear = new Map<T, number>();
  let year = Number.MIN_SAFE_INTEGER;
  for (const event of narrative) {
    year = event.date.earliest ?? year;
    sortYear.set(event, year);
  }
  // sort() is stable: equal years keep the narrative order.
  return narrative.sort((a, b) => sortYear.get(a)! - sortYear.get(b)!);
}
