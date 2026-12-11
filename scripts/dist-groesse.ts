// Bricht den Build ab, wenn dist/ 50 MB erreicht. IONOS Deploy Now lehnt ein
// Deployment ab, dessen Dateien zusammen größer als 50 003 968 Byte sind (ADR 0001, S-01).
import { readdir, stat } from "node:fs/promises";

const limit = 50_000_000;

let total = 0;
for (const entry of await readdir("dist", {
  recursive: true,
  withFileTypes: true,
})) {
  if (entry.isFile())
    total += (await stat(`${entry.parentPath}/${entry.name}`)).size;
}

console.log(`dist/: ${total} Byte, Grenze ${limit} Byte`);
if (total >= limit) {
  console.error("dist/ ist zu groß für IONOS Deploy Now.");
  process.exitCode = 1;
}
