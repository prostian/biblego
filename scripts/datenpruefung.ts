import { existsSync, readdirSync, readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { checkRecords } from "./datensatzregeln.ts";
import { checkCompleteness } from "./vollstaendigkeitsregeln.ts";

const SCHEMA_OF = {
  books: "book",
  places: "place",
  events: "event",
  stories: "story",
  routes: "route",
  stays: "stay",
  polities: "polity",
  "map-states": "map-state",
  persons: "person",
  sources: "source",
  translations: "translation",
  waters: "water",
} as const;

export type FileName = keyof typeof SCHEMA_OF;
export type Dataset = Partial<Record<FileName, unknown[]>>;
export interface Finding {
  file: string;
  path: string;
  message: string;
  warning?: boolean;
}
export type Problem = Omit<Finding, "file">;
export type Node = Record<string, unknown>;

const ajv = new Ajv2020({ allErrors: true, strictTypes: false });
addFormats(ajv);
for (const name of readdirSync("schema").filter((name) =>
  name.endsWith(".json"),
)) {
  ajv.addSchema(readJson(`schema/${name}`) as object);
}

function readJson(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new Error(`${path}: ${(error as Error).message}`);
  }
}

export function loadDataset(dir: string): Dataset {
  const dataset: Dataset = {};
  for (const file of Object.keys(SCHEMA_OF) as FileName[]) {
    const path = `${dir}/${file}.json`;
    if (existsSync(path)) dataset[file] = readJson(path) as unknown[];
  }
  return dataset;
}

function schemaFindings(file: FileName, records: unknown[]): Finding[] {
  const validate = ajv.compile({
    type: "array",
    items: {
      $ref: `https://biblego.info/schema/${SCHEMA_OF[file]}.schema.json`,
    },
  });
  validate(records);
  return (validate.errors ?? []).map((error) => ({
    file: `${file}.json`,
    path: error.instancePath,
    message: `${error.message} ${JSON.stringify(error.params)}`,
  }));
}

/** Die Regeln setzen schemagültige Datensätze voraus, deshalb erst das Schema. */
export function checkDataset(dataset: Dataset, complete = false): Finding[] {
  const files = Object.keys(dataset) as FileName[];
  const findings = files.flatMap((file) =>
    schemaFindings(file, dataset[file] ?? []),
  );
  if (findings.length > 0) return findings;
  return [
    ...checkRecords(dataset),
    ...(complete ? checkCompleteness(dataset) : []),
  ];
}
