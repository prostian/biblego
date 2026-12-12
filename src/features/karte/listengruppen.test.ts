import { expect, test } from "vitest";
import type { EventSummary } from "../../data/grundpaket";
import { groupByBook } from "./listengruppen";

const list = (...books: string[]) =>
  books.map((book, index) => ({ id: `e${index}`, book }) as EventSummary);

test("kurze Liste bleibt ein Abschnitt ohne Buch", () => {
  const events = list(...Array<string>(19).fill("gen"));
  expect(groupByBook(events)).toEqual([{ events }]);
});

test("ab 20 Einträgen ein Abschnitt je Buch in Listenreihenfolge", () => {
  const events = list(
    ...Array<string>(10).fill("2sam"),
    ...Array<string>(8).fill("1koen"),
    "jer",
    "2koen",
  );
  const groups = groupByBook(events);
  expect(groups.map(({ book, events }) => [book, events.length])).toEqual([
    ["2sam", 10],
    ["1koen", 8],
    ["jer", 1],
    ["2koen", 1],
  ]);
  expect(groups.flatMap(({ events }) => events)).toEqual(events);
});
