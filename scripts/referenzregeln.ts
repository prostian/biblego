import type {
  Dataset,
  FileName,
  Finding,
  Node,
  Problem,
} from "./datenpruefung.ts";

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

export type KnownIds = Map<FileName, Set<unknown>>;

export function knownIds(dataset: Dataset): KnownIds {
  return new Map(
    Object.values(REFERENCES).map((file) => [
      file,
      new Set(((dataset[file] ?? []) as Node[]).map((record) => record.id)),
    ]),
  );
}

/** Regel A2: Jeder Verweis zeigt auf einen Datensatz im selben Bestand. */
export function referenceProblems(
  node: Node,
  path: string,
  ids: KnownIds,
): Problem[] {
  return Object.entries(REFERENCES).flatMap(([key, file]) =>
    [node[key]]
      .flat()
      .filter(
        (id) => id !== undefined && id !== null && !ids.get(file)?.has(id),
      )
      .map((id) => ({
        path: `${path}/${key}`,
        message: `„${id}“ fehlt in ${file}.json`,
      })),
  );
}

/** Regel A2: IDs sind je Datei eindeutig, damit jeder Verweis ein Ziel hat. */
export function duplicateIdProblems(dataset: Dataset): Finding[] {
  return (Object.keys(dataset) as FileName[]).flatMap((file) => {
    const seen = new Set<unknown>();
    return ((dataset[file] ?? []) as Node[]).flatMap(({ id }, index) => {
      const duplicate = seen.has(id);
      seen.add(id);
      if (!duplicate) return [];
      const message = `id „${id}“ kommt doppelt vor`;
      return [{ file: `${file}.json`, path: `/${index}/id`, message }];
    });
  });
}
