import type { Dataset, Finding } from "./datenpruefung.ts";

interface Book {
  id: string;
  canonical_order: number;
  overlay: boolean;
}
interface EventRecord {
  refs: { book: string }[];
  map_state_id?: string;
}

const CANON = 73;

function bookProblems(
  book: Book,
  index: number,
  events: EventRecord[],
): Finding[] {
  if (!book.overlay) return [];
  const own = events.filter((event) =>
    event.refs.some((ref) => ref.book === book.id),
  );
  const problems: string[] = [];
  if (own.length === 0) problems.push("Buch mit overlay hat kein Ereignis");
  if (!own.some((event) => event.map_state_id))
    problems.push("Buch mit overlay erreicht keinen Kartenstand");
  return problems.map((message) => ({
    file: "books.json",
    path: `/${index}`,
    message,
    warning: true,
  }));
}

/** Vollständigkeitsregeln B12–B14; bis zum Release nur Warnungen. */
export function checkCompleteness(dataset: Dataset): Finding[] {
  const books = dataset.books as Book[] | undefined;
  if (!books) return [];
  const events = (dataset.events ?? []) as EventRecord[];
  const orders = new Set(books.map((book) => book.canonical_order));
  const canonProblems =
    books.length === CANON && orders.size === CANON
      ? []
      : [
          {
            file: "books.json",
            path: "",
            message: `erwartet ${CANON} Bücher mit canonical_order 1–${CANON}`,
            warning: true,
          },
        ];
  return [
    ...canonProblems,
    ...books.flatMap((book, index) => bookProblems(book, index, events)),
  ];
}
