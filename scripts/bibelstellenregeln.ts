import { liesIn, type BibleRef } from "../src/domain/bibelstelle.ts";
import type { Dataset, Node, Problem } from "./datenpruefung.ts";

export interface BibleRefContext {
  chapters: Map<string, number>;
  vulgateRanges: BibleRef[];
}

export function bibleRefContext(dataset: Dataset): BibleRefContext {
  const books = (dataset.books ?? []) as Node[];
  const translations = (dataset.translations ?? []) as {
    partial_coverage?: { refs: BibleRef[] }[];
  }[];
  return {
    chapters: new Map(
      books.map((book) => [book.id as string, book.chapters as number]),
    ),
    vulgateRanges: translations
      .flatMap((translation) => translation.partial_coverage ?? [])
      .flatMap((part) => part.refs),
  };
}

/** Regel A5: Kapitel im Buch; vulgate nur in Bereichen mit partial_coverage. */
export function bibleRefProblems(
  node: Node,
  path: string,
  context: BibleRefContext,
): Problem[] {
  if (typeof node.book !== "string" || typeof node.chapter !== "number")
    return [];
  const ref = node as unknown as BibleRef;
  const problems: Problem[] = [];
  const chapters = context.chapters.get(ref.book) ?? Infinity;
  if (Math.max(ref.chapter, ref.chapter_to ?? 0) > chapters) {
    problems.push({ path, message: `${ref.book} hat nur ${chapters} Kapitel` });
  }
  if (
    ref.versification === "vulgate" &&
    !context.vulgateRanges.some((range) => liesIn(ref, range))
  ) {
    problems.push({
      path,
      message:
        "vulgate nur in Bereichen mit partial_coverage einer Übersetzung",
    });
  }
  return problems;
}
