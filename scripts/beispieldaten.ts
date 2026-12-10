import { loadDataset, type Dataset } from "./datenpruefung.ts";
import { checkRecords } from "./datensatzregeln.ts";

/** Beispieldaten mit gezielten Änderungen, z. B. { "events/0/place_id": "x" }. */
export function examplesWith(changes: Record<string, unknown>): Dataset {
  const dataset = loadDataset("data/examples");
  for (const [path, value] of Object.entries(changes)) {
    const keys = path.split("/");
    const last = keys.pop() as string;
    const parent = keys.reduce<unknown>(
      (node, key) => (node as Record<string, unknown>)[key],
      dataset,
    );
    (parent as Record<string, unknown>)[last] = value;
  }
  return dataset;
}

/** Fundstellen aller Fehler (ohne Warnungen) als „datei#pfad“. */
export function errorLocations(dataset: Dataset): string[] {
  return checkRecords(dataset)
    .filter((finding) => !finding.warning)
    .map(({ file, path }) => `${file}#${path}`);
}
