import { readFileSync } from "node:fs";
import { liesIn, type BibleRef } from "../src/domain/bibelstelle.ts";
import { anchorProblem } from "./ankerpunkte.ts";
import type { Dataset, FileName, Finding } from "./datenpruefung.ts";

interface SourceRef {
  type: string;
}
interface Candidate {
  lat: number;
  lon: number;
  confidence: string;
  sources: SourceRef[];
}
interface Place {
  confidence: string;
  candidates: Candidate[];
}
interface EventRecord {
  id: string;
  refs: BibleRef[];
  date: { earliest?: number; latest?: number; precision: string };
  story_id: string;
}
interface Story {
  id: string;
  event_ids: string[];
}
type Node = Record<string, unknown>;
type Problem = Omit<Finding, "file">;
interface Context {
  ids: Map<FileName, Set<unknown>>;
  chapters: Map<string, number>;
  vulgateRanges: BibleRef[];
}

const REFERENCES: Record<string, FileName> = {
  place_id: "places",
  story_id: "stories",
  stay_id: "stays",
  map_state_id: "map-states",
  person_ids: "persons",
  primary_book: "books",
  book: "books",
  event_ids: "events",
  polity_ids: "polities",
  route_id: "routes",
  start_event: "events",
  end_event: "events",
  continues_in: "books",
  valid_from_event: "events",
  translation: "translations",
  source_id: "sources",
  coverage: "books",
  dataset: "sources",
};

const common = JSON.parse(readFileSync("schema/common.schema.json", "utf8"));
const LATIN = new RegExp(common.$defs.i18nText.properties.de.pattern, "u");
const EXTERNAL_SOURCES = ["dataset", "reference", "url"];
const DISPUTED =
  "umstritten, aber ohne Beleg vom Typ dataset, reference oder url";

function eachNode(value: unknown, path: string): [Node, string][] {
  if (typeof value !== "object" || value === null) return [];
  const children = Object.entries(value).flatMap(([key, child]) =>
    eachNode(child, `${path}/${key}`),
  );
  return Array.isArray(value) ? children : [[value as Node, path], ...children];
}

function referenceProblems(
  node: Node,
  path: string,
  context: Context,
): Problem[] {
  return Object.entries(REFERENCES).flatMap(([key, file]) =>
    [node[key]]
      .flat()
      .filter(
        (id) =>
          id !== undefined && id !== null && !context.ids.get(file)?.has(id),
      )
      .map((id) => ({
        path: `${path}/${key}`,
        message: `„${id}“ fehlt in ${file}.json`,
      })),
  );
}

function bibleRefProblems(
  node: Node,
  path: string,
  context: Context,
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

function nodeProblems(node: Node, path: string, context: Context): Problem[] {
  const problems = [
    ...referenceProblems(node, path, context),
    ...bibleRefProblems(node, path, context),
  ];
  if ((node.earliest as number) > (node.latest as number)) {
    problems.push({ path, message: "earliest liegt nach latest" });
  }
  for (const field of ["aliases", "alt_names"]) {
    ((node[field] ?? []) as string[]).forEach((name, index) => {
      if (!LATIN.test(name))
        problems.push({
          path: `${path}/${field}/${index}`,
          message: `„${name}“ ist nicht lateinisch`,
        });
    });
  }
  return problems;
}

function eventProblems(events: EventRecord[], stories: Story[]): Finding[] {
  const storyEvents = new Map(
    stories.map((story) => [story.id, story.event_ids]),
  );
  return events.flatMap((event, index) => {
    const problems: Finding[] = [];
    const anchor = anchorProblem(event.refs[0], event.date);
    if (anchor)
      problems.push({
        file: "events.json",
        path: `/${index}/date`,
        message: anchor,
      });
    if (!storyEvents.get(event.story_id)?.includes(event.id)) {
      const message = `fehlt in event_ids von „${event.story_id}“`;
      problems.push({
        file: "events.json",
        path: `/${index}/story_id`,
        message,
      });
    }
    return problems;
  });
}

const hasExternalSource = (sources: SourceRef[]) =>
  sources.some((source) => EXTERNAL_SOURCES.includes(source.type));

function candidateProblems(candidate: Candidate, path: string): Finding[] {
  const problems: Finding[] = [];
  if (
    candidate.confidence === "disputed" &&
    !hasExternalSource(candidate.sources)
  ) {
    problems.push({ file: "places.json", path, message: DISPUTED });
  }
  const { lat, lon } = candidate;
  if (lon < -10 || lon > 65 || lat < 10 || lat > 50) {
    const message = "Koordinate außerhalb 10° W – 65° O, 10° N – 50° N";
    problems.push({ file: "places.json", path, message, warning: true });
  }
  return problems;
}

function placeProblems(places: Place[]): Finding[] {
  return places.flatMap((place, index) => {
    const problems: Finding[] = [];
    const sources = place.candidates.flatMap((candidate) => candidate.sources);
    if (place.confidence === "disputed" && !hasExternalSource(sources)) {
      problems.push({
        file: "places.json",
        path: `/${index}`,
        message: DISPUTED,
      });
    }
    place.candidates.forEach((candidate, i) =>
      problems.push(
        ...candidateProblems(candidate, `/${index}/candidates/${i}`),
      ),
    );
    return problems;
  });
}

function createContext(dataset: Dataset): Context {
  const records = (file: FileName) => (dataset[file] ?? []) as Node[];
  const translations = records("translations") as {
    partial_coverage?: { refs: BibleRef[] }[];
  }[];
  return {
    ids: new Map(
      Object.values(REFERENCES).map((file) => [
        file,
        new Set(records(file).map((record) => record.id)),
      ]),
    ),
    chapters: new Map(
      records("books").map((book) => [
        book.id as string,
        book.chapters as number,
      ]),
    ),
    vulgateRanges: translations
      .flatMap((translation) => translation.partial_coverage ?? [])
      .flatMap((part) => part.refs),
  };
}

/**
 * Datensatzregeln A2–A10 aus schema/README.md, Abschnitt „Prüfungen“.
 * A8 ergibt sich aus A1 (Lizenz-Allowlist im Schema) und A2 (Quelle existiert).
 */
export function checkRecords(dataset: Dataset): Finding[] {
  const context = createContext(dataset);
  const files = Object.keys(dataset) as FileName[];
  const nodeFindings = files.flatMap((file) =>
    eachNode(dataset[file], "").flatMap(([node, path]) =>
      nodeProblems(node, path, context).map((problem) => ({
        file: `${file}.json`,
        ...problem,
      })),
    ),
  );
  return [
    ...nodeFindings,
    ...eventProblems(
      (dataset.events ?? []) as EventRecord[],
      (dataset.stories ?? []) as Story[],
    ),
    ...placeProblems((dataset.places ?? []) as Place[]),
  ];
}
