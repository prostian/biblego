// Spike #63, Frage 4: Wie groß wird der Ausschnitt einer PMTiles-Datei bis Zoom N?
// Liest nur Kopf und Verzeichnisse der Quelle per HTTP-Range und summiert die
// Kachelgrößen im Ausschnitt. Gleiche Kacheln (Meer) zählen einmal, wie bei
// `pmtiles extract`. Aufruf: node groesse.mjs <url> <west,süd,ost,nord> <maxzoom>
import { gunzipSync } from "node:zlib";

const [url, bboxArg, maxZoomArg, everyArg] = process.argv.slice(2);
const every = Number(everyArg ?? 1);
const sample = [];
const [west, south, east, north] = bboxArg.split(",").map(Number);
const maxZoom = Number(maxZoomArg);

async function range(offset, length) {
  const res = await fetch(url, { headers: { Range: `bytes=${offset}-${offset + length - 1}` } });
  if (res.status !== 206) throw new Error(`HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

function readVarint(buf, pos) {
  let value = 0, shift = 1, byte;
  do {
    byte = buf[pos.i++];
    value += (byte & 0x7f) * shift;
    shift *= 128;
  } while (byte & 0x80);
  return value;
}

function parseDirectory(buf) {
  const pos = { i: 0 };
  const n = readVarint(buf, pos);
  const entries = Array.from({ length: n }, () => ({}));
  let id = 0;
  for (const e of entries) e.tileId = id += readVarint(buf, pos);
  for (const e of entries) e.runLength = readVarint(buf, pos);
  for (const e of entries) e.length = readVarint(buf, pos);
  entries.forEach((e, k) => {
    const v = readVarint(buf, pos);
    e.offset = v === 0 && k > 0 ? entries[k - 1].offset + entries[k - 1].length : v - 1;
  });
  return entries;
}

const zoomStart = (z) => (4 ** z - 1) / 3;

function idToTile(id) {
  let z = 0;
  while (zoomStart(z + 1) <= id) z++;
  const n = 2 ** z;
  let t = id - zoomStart(z), x = 0, y = 0;
  for (let s = 1; s < n; s *= 2) {
    const rx = 1 & (t / 2), ry = 1 & (t ^ rx);
    if (ry === 0) {
      if (rx === 1) [x, y] = [s - 1 - x, s - 1 - y];
      [x, y] = [y, x];
    }
    x += s * rx;
    y += s * ry;
    t = Math.floor(t / 4);
  }
  return { z, x, y };
}

function tileRange(z) {
  const n = 2 ** z;
  const tx = (lon) => Math.floor(((lon + 180) / 360) * n);
  const ty = (lat) => {
    const r = (lat * Math.PI) / 180;
    return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n);
  };
  return { x0: tx(west), x1: tx(east), y0: ty(north), y1: ty(south) };
}

const header = await range(0, 127);
const u64 = (o) => Number(header.readBigUInt64LE(o));
const leafBase = u64(40);
const ranges = Array.from({ length: maxZoom + 1 }, (_, z) => tileRange(z));
const lastId = zoomStart(maxZoom + 1);
const perZoom = Array.from({ length: maxZoom + 1 }, () => ({ tiles: 0, bytes: 0 }));
const seen = new Set();
let directoryBytes = 0;

function count(entry) {
  for (let id = entry.tileId; id < entry.tileId + entry.runLength && id < lastId; id++) {
    const { z, x, y } = idToTile(id);
    const r = ranges[z];
    if (x < r.x0 || x > r.x1 || y < r.y0 || y > r.y1) continue;
    perZoom[z].tiles++;
    if (seen.has(entry.offset)) continue;
    seen.add(entry.offset);
    perZoom[z].bytes += entry.length;
    if (z === maxZoom && seen.size % every === 0) sample.push(entry);
  }
}

async function walk(buf) {
  directoryBytes += buf.length;
  const entries = parseDirectory(gunzipSync(buf));
  for (const [k, e] of entries.entries()) {
    if (e.tileId >= lastId) break;
    if (e.runLength > 0) count(e);
    else await walk(await range(leafBase + e.offset, e.length));
    if (k % 50 === 0 && e.runLength === 0) process.stderr.write(".");
  }
}

await walk(await range(u64(8), u64(16)));
process.stderr.write("\n");
const tileBase = u64(56);
const layers = {};
function field(buf, pos) { const key = readVarint(buf, pos); return { no: Math.floor(key / 8), type: key & 7 }; }
for (const e of sample) {
  const tile = gunzipSync(await range(tileBase + e.offset, e.length));
  const pos = { i: 0 };
  while (pos.i < tile.length) {
    const { no, type } = field(tile, pos);
    if (type !== 2) throw new Error("unerwartet");
    const len = readVarint(tile, pos), layer = tile.subarray(pos.i, pos.i + len);
    pos.i += len;
    const lp = { i: 0 }; let name = "?";
    while (lp.i < layer.length) { const f = field(layer, lp); if (f.type === 2) { const l = readVarint(layer, lp); if (f.no === 1) { name = layer.subarray(lp.i, lp.i + l).toString(); break; } lp.i += l; } else if (f.type === 0) readVarint(layer, lp); else lp.i += f.type === 1 ? 8 : 4; }
    const gz = (await import("node:zlib")).gzipSync(layer).length;
    layers[name] = (layers[name] ?? 0) + gz;
  }
}
const sum = Object.values(layers).reduce((a, b) => a + b, 0);
console.log("z" + maxZoom + ", Stichprobe " + sample.length + " Kacheln, Anteil je Ebene (gzip je Ebene):");
for (const [k, v] of Object.entries(layers).sort((a, b) => b[1] - a[1])) console.log("  " + k.padEnd(16) + (100 * v / sum).toFixed(1) + " %");
