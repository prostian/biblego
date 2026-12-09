import { liesIn, type BibleRef } from "../src/domain/bibelstelle.ts";
import type { Dataset, Finding, Node } from "./datenpruefung.ts";
import {
  loadFulltext,
  missingVerses,
  versesIn,
  type Fulltext,
} from "./volltext.ts";

interface EventRecord {
  refs: BibleRef[];
  key_verse: BibleRef;
  place_id?: string | null;
  person_ids?: string[];
}
interface Named {
  id: string;
  name: { de: string };
  aliases?: string[];
}
interface Context {
  fulltextOf: (ref: BibleRef) => Fulltext | undefined;
  places: Map<string, string[]>;
  persons: Map<string, string[]>;
}

const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Name am Wortanfang, damit z. B. „Ham“ nicht in „Abraham“ gefunden wird. */
const mentions = (text: string, name: string) =>
  new RegExp(`(?<!\\p{L})${escapeRegExp(name)}`, "u").test(text);

function namesById(dataset: Dataset, file: "places" | "persons") {
  const records = (dataset[file] ?? []) as Named[];
  return new Map(
    records.map((record) => [
      record.id,
      [record.name.de, ...(record.aliases ?? [])],
    ]),
  );
}

/** Volltext über die Übersetzung des Buchs; Stellen in vulgate erst ab #35. */
function fulltextFinder(dataset: Dataset): Context["fulltextOf"] {
  const books = (dataset.books ?? []) as Node[];
  const translationOf = new Map(
    books.map((book) => [book.id, book.translation as string | undefined]),
  );
  return (ref) => {
    const translation = translationOf.get(ref.book);
    if (!translation || ref.versification === "vulgate") return undefined;
    return loadFulltext(translation);
  };
}

function refProblems(
  event: EventRecord,
  path: string,
  context: Context,
): Finding[] {
  const located: [BibleRef, string][] = [
    ...event.refs.map((ref, i): [BibleRef, string] => [ref, `/refs/${i}`]),
    [event.key_verse, "/key_verse"],
  ];
  const problems = located.flatMap(([ref, refPath]) => {
    const fulltext = context.fulltextOf(ref);
    return (fulltext ? missingVerses(fulltext, ref) : []).map((verse) => ({
      file: "events.json",
      path: path + refPath,
      message: `${verse} fehlt im Volltext`,
    }));
  });
  if (!event.refs.some((ref) => liesIn(event.key_verse, ref))) {
    const message = "key_verse liegt in keiner Stelle aus refs";
    problems.push({ file: "events.json", path: `${path}/key_verse`, message });
  }
  return problems;
}

function nameWarnings(
  event: EventRecord,
  path: string,
  context: Context,
): Finding[] {
  const passage = event.refs
    .flatMap((ref) => {
      const fulltext = context.fulltextOf(ref);
      return fulltext ? versesIn(fulltext, ref) : [];
    })
    .map((verse) => verse.text)
    .join(" ");
  if (!passage) return [];
  const named: [string[] | undefined, string][] = (event.person_ids ?? []).map(
    (id, i) => [context.persons.get(id), `${path}/person_ids/${i}`],
  );
  if (event.place_id) {
    named.push([context.places.get(event.place_id), `${path}/place_id`]);
  }
  return named
    .filter(([names]) => names && !names.some((n) => mentions(passage, n)))
    .map(([names, namePath]) => ({
      file: "events.json",
      path: namePath,
      message: `„${names?.[0]}“ kommt in den Stellen nicht vor, auch kein Alias`,
      warning: true,
    }));
}

/**
 * Regel A11, Volltext-Abgleich: Verse existieren und key_verse liegt in refs
 * (Fehler); Orte und Personen kommen in den Stellen vor (Warnung, FR-55).
 */
export function fulltextProblems(dataset: Dataset): Finding[] {
  const context = {
    fulltextOf: fulltextFinder(dataset),
    places: namesById(dataset, "places"),
    persons: namesById(dataset, "persons"),
  };
  const events = (dataset.events ?? []) as EventRecord[];
  return events.flatMap((event, index) => [
    ...refProblems(event, `/${index}`, context),
    ...nameWarnings(event, `/${index}`, context),
  ]);
}
