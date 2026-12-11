// Lädt die Kartendateien aus dem GitHub-Release karten-<stand> nach public/karten/
// und prüft ihre SHA-256-Summen (FR-10, ADR 0001). Erzeugt werden sie mit
// scripts/karten.sh. Vorhandene Dateien mit richtiger Summe werden nicht neu geladen,
// Dateien eines älteren Stands gelöscht.
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import maps from "../src/map/kartendateien.json" with { type: "json" };

const folder = "public/karten/";
const release = `https://github.com/prostian/biblego/releases/download/karten-${maps.stand}/`;

const sha256 = (data: Uint8Array) =>
  createHash("sha256").update(data).digest("hex");

async function load(name: string, expected: string) {
  const existing = await readFile(folder + name).catch(() => undefined);
  if (existing && sha256(existing) === expected) return;
  const response = await fetch(release + name);
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
  const data = new Uint8Array(await response.arrayBuffer());
  if (sha256(data) !== expected) throw new Error(`${name}: falsche SHA-256`);
  await writeFile(folder + name, data);
  console.log(`Kartendatei geladen: ${name}`);
}

await mkdir(folder, { recursive: true });
for (const name of await readdir(folder)) {
  if (!(name in maps.sha256)) await rm(folder + name);
}
for (const [name, sum] of Object.entries(maps.sha256)) await load(name, sum);
