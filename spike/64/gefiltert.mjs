// Spike #64: Wie groß wären die gespeicherten Spannen einer Sitzung, wenn die
// Kartendatei nur `earth` und `water` enthielte (Entscheidung aus #63)?
// Liest die Spannen aus offline.spec.ts (spannen.json) aus der lokalen Datei,
// behält je Kachel nur diese Ebenen und komprimiert neu. Kopf und Verzeichnis
// zählen unverändert. Aufruf: node gefiltert.mjs <datei.pmtiles> <spannen.json>
import { readFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";

const [file, rangesFile] = process.argv.slice(2);
const archive = readFileSync(file);
const tileDataOffset = Number(archive.readBigUInt64LE(56));
const keep = ["earth", "water"];

function readVarint(buf, pos) {
  let value = 0, shift = 1, byte;
  do {
    byte = buf[pos.i++];
    value += (byte & 0x7f) * shift;
    shift *= 128;
  } while (byte & 0x80);
  return value;
}

// Eine MVT-Kachel ist eine Folge von Ebenen (Feld 3); Feld 1 jeder Ebene ist ihr Name.
function keptLayers(tile) {
  const pos = { i: 0 }, kept = [];
  while (pos.i < tile.length) {
    const start = pos.i;
    readVarint(tile, pos);
    const length = readVarint(tile, pos);
    const body = tile.subarray(pos.i, pos.i + length);
    pos.i += length;
    const lp = { i: 0 };
    readVarint(body, lp);
    const nameLength = readVarint(body, lp);
    if (keep.includes(body.subarray(lp.i, lp.i + nameLength).toString())) kept.push(tile.subarray(start, pos.i));
  }
  return kept;
}

let full = 0, filtered = 0;
for (const range of JSON.parse(readFileSync(rangesFile, "utf8"))) {
  const [from, to] = range.replace("bytes=", "").split("-").map(Number);
  const bytes = archive.subarray(from, to + 1);
  full += bytes.length;
  if (from < tileDataOffset) filtered += bytes.length;
  else filtered += gzipSync(Buffer.concat(keptLayers(gunzipSync(bytes)))).length;
}
console.log(`Alle Ebenen: ${(full / 1e6).toFixed(2)} MB, nur ${keep.join(" + ")}: ${(filtered / 1e6).toFixed(2)} MB`);
