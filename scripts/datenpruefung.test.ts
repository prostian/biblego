import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import { checkDataset, loadDataset, type Dataset } from "./datenpruefung.ts";

function examplesWith(changes: Record<string, unknown>): Dataset {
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

test("Beispieldaten bestehen ohne Befund", () => {
  expect(checkDataset(loadDataset("data/examples"))).toEqual([]);
});

test("leerer Bestand besteht, auch mit Vollständigkeitsregeln", () => {
  const emptyDir = mkdtempSync(join(tmpdir(), "biblego-"));
  expect(checkDataset(loadDataset(emptyDir), true)).toEqual([]);
});

test.each([
  [
    "hebräischer Titel",
    { "events/0/title/de": "מגדל בבל" },
    "events.json#/0/title/de",
  ],
  ["Jahr 0", { "events/7/date/latest": 0 }, "events.json#/7/date/latest"],
  [
    "undatable mit Jahr",
    { "events/7/date/precision": "undatable" },
    "events.json#/7/date",
  ],
  [
    "expliziter Ort fehlt",
    { "events/7/place_id": undefined },
    "events.json#/7",
  ],
  [
    "Ereignis ohne Erzählstrang",
    { "events/7/story_id": undefined },
    "events.json#/7",
  ],
  [
    "unbekannte Kategorie",
    { "events/7/category": "wunder" },
    "events.json#/7/category",
  ],
  [
    "ND-Lizenz",
    { "sources/0/license": "CC-BY-ND-4.0" },
    "sources.json#/0/license",
  ],
  [
    "fremde Quelle ohne Version",
    { "sources/0/version": undefined },
    "sources.json#/0",
  ],
  [
    "fremde Quelle ohne Bezugsdatum",
    { "sources/0/retrieved": undefined },
    "sources.json#/0",
  ],
  [
    "GISCO kommerziell nutzbar",
    { "sources/1/commercial_use": true },
    "sources.json#/1/commercial_use",
  ],
  [
    "symbolic außerhalb Gen 1,1–11,26",
    { "events/7/date/precision": "symbolic" },
    "events.json#/7/date",
  ],
  [
    "umstrittener Kandidat ohne Fremdbeleg",
    { "places/4/candidates/0/confidence": "disputed" },
    "places.json#/4/candidates/0",
  ],
  ["Ereignis ohne Bibelstelle", { "events/7/refs": [] }, "events.json#/7/refs"],
  [
    "Koordinate ohne Beleg",
    { "places/0/candidates/0/sources": [] },
    "places.json#/0/candidates/0/sources",
  ],
  [
    "Ort unknown mit Koordinate",
    { "places/0/confidence": "unknown" },
    "places.json#/0/candidates",
  ],
])("%s schlägt fehl", (_, changes, location) => {
  const errors = checkDataset(examplesWith(changes)).filter(
    (finding) => !finding.warning,
  );
  expect(errors.map(({ file, path }) => `${file}#${path}`)).toContain(location);
});

test("eigene Quelle braucht weder Version noch Bezugsdatum", () => {
  const ownSource = {
    "sources/0/license": "own",
    "sources/0/version": undefined,
    "sources/0/retrieved": undefined,
  };
  expect(checkDataset(examplesWith(ownSource))).toEqual([]);
});

test("ungültiges JSON nennt die Datei", () => {
  const dir = mkdtempSync(join(tmpdir(), "biblego-"));
  writeFileSync(join(dir, "events.json"), "[{");
  expect(() => loadDataset(dir)).toThrow(/events\.json: /);
});
