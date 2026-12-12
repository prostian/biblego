/** Erzeugt aus data/ die ausgelieferten Datenpakete in dist/data (ADR 0001). */
import { mkdirSync, writeFileSync } from "node:fs";
import { loadDataset } from "./datenpruefung.ts";
import { basePackage } from "./grundpaket.ts";
import { extractKeyVerses } from "./schluesselverse.ts";

const OUT = "dist/data";

try {
  const dataset = loadDataset("data");
  const keyVerses = extractKeyVerses(dataset);
  const base = basePackage(dataset);
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/schluesselverse.json`, JSON.stringify(keyVerses));
  writeFileSync(`${OUT}/grundpaket.json`, JSON.stringify(base));
  const count = Object.keys(keyVerses).length;
  console.log(`${count} Schlüsselverse nach ${OUT}/schluesselverse.json`);
  console.log(
    `${base.events.length} Ereignisse an ${base.places.length} Orten nach ${OUT}/grundpaket.json`,
  );
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
