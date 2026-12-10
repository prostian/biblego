import { readFileSync } from "node:fs";
import {
  bibleRefContext,
  bibleRefProblems,
  type BibleRefContext,
} from "./bibelstellenregeln.ts";
import type {
  Dataset,
  FileName,
  Finding,
  Node,
  Problem,
} from "./datenpruefung.ts";
import { eventProblems } from "./ereignisregeln.ts";
import { placeProblems } from "./ortsregeln.ts";
import {
  duplicateIdProblems,
  knownIds,
  referenceProblems,
  type KnownIds,
} from "./referenzregeln.ts";
import { fulltextProblems } from "./volltextregeln.ts";

interface Context {
  ids: KnownIds;
  bibleRefs: BibleRefContext;
}

const common = JSON.parse(readFileSync("schema/common.schema.json", "utf8"));
const LATIN = new RegExp(common.$defs.i18nText.properties.de.pattern, "u");

function eachNode(value: unknown, path: string): [Node, string][] {
  if (typeof value !== "object" || value === null) return [];
  const children = Object.entries(value).flatMap(([key, child]) =>
    eachNode(child, `${path}/${key}`),
  );
  return Array.isArray(value) ? children : [[value as Node, path], ...children];
}

/** Regeln je Knoten: A2, A5 und hier A3 (Spanne) und A10 (Schrift). */
function nodeProblems(node: Node, path: string, context: Context): Problem[] {
  const problems = [
    ...referenceProblems(node, path, context.ids),
    ...bibleRefProblems(node, path, context.bibleRefs),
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

/**
 * Datensatzregeln A2–A11 aus schema/README.md, Abschnitt „Prüfungen“.
 * A8 ergibt sich aus A1 (Lizenz-Allowlist im Schema) und A2 (Quelle existiert).
 */
export function checkRecords(dataset: Dataset): Finding[] {
  const context = {
    ids: knownIds(dataset),
    bibleRefs: bibleRefContext(dataset),
  };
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
    ...duplicateIdProblems(dataset),
    ...eventProblems(dataset),
    ...placeProblems(dataset),
    ...fulltextProblems(dataset),
  ];
}
