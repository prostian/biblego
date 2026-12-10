/** Erzeugt aus data/ die ausgelieferten Datenpakete in dist/data (ADR 0001). */
import { mkdirSync, writeFileSync } from "node:fs";
import { loadDataset } from "./datenpruefung.ts";
import { extractKeyVerses } from "./schluesselverse.ts";

const OUT = "dist/data";

try {
  const keyVerses = extractKeyVerses(loadDataset("data"));
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/schluesselverse.json`, JSON.stringify(keyVerses));
  const count = Object.keys(keyVerses).length;
  console.log(`${count} Schlüsselverse nach ${OUT}/schluesselverse.json`);
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
