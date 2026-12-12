/** Erzeugt aus data/ die ausgelieferten Datenpakete in dist/data (ADR 0001). */
import { mkdirSync, writeFileSync } from "node:fs";
import { loadDataset } from "./datenpruefung.ts";
import { detailPackages } from "./detailpaket.ts";
import { basePackage } from "./grundpaket.ts";
import { extractKeyVerses } from "./schluesselverse.ts";

const OUT = "dist/data";

try {
  const dataset = loadDataset("data");
  const base = basePackage(dataset);
  const details = detailPackages(dataset, extractKeyVerses(dataset));
  mkdirSync(`${OUT}/buch`, { recursive: true });
  writeFileSync(`${OUT}/grundpaket.json`, JSON.stringify(base));
  for (const [book, events] of Object.entries(details)) {
    writeFileSync(`${OUT}/buch/${book}.json`, JSON.stringify(events));
  }
  console.log(
    `${base.events.length} Ereignisse an ${base.places.length} Orten nach ${OUT}/grundpaket.json`,
  );
  console.log(
    `Detailpakete für ${Object.keys(details).length} Bücher nach ${OUT}/buch/`,
  );
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
