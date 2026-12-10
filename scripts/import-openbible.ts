/**
 * Wandelt die Bible Geocoding Data von OpenBible.info in
 * data/ortsdaten/openbible.tsv um.
 * Aufruf: npm run import:openbible -- <ordner-des-openbible-repos>
 * Übernommen werden die Lagen aller Identifikationen, die OpenBible noch
 * vertritt (Score > 0). Koordinaten aus OpenStreetMap bleiben draußen, weil
 * sie unter ODbL stehen und nicht unter CC BY 4.0 wie der Rest.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { formatLocations, OPENBIBLE_FILE, type Location } from "./openbible.ts";

interface Resolution {
  lonlat?: string;
  modern_basis_id?: string;
}
interface AncientPlace {
  id: string;
  friendly_id: string;
  identifications: {
    score: { time_total: number };
    resolutions?: Resolution[];
  }[];
}
interface ModernLocation {
  id: string;
  coordinates_source?: { type?: string };
}

const readJsonLines = <T>(file: string): T[] =>
  readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as T);

const [dir] = process.argv.slice(2);
const fromOsm = new Set(
  readJsonLines<ModernLocation>(`${dir}/data/modern.jsonl`)
    .filter((location) => location.coordinates_source?.type === "osm")
    .map((location) => location.id),
);

function locationsOf(place: AncientPlace): Location[] {
  const resolutions = place.identifications
    .filter((identification) => identification.score.time_total > 0)
    .flatMap((identification) => identification.resolutions ?? [])
    .filter((r) => r.lonlat && !fromOsm.has(r.modern_basis_id ?? ""));
  const lonlats = new Set(resolutions.map((r) => r.lonlat as string));
  return [...lonlats].map((lonlat) => {
    const [lon, lat] = lonlat.split(",").map(Number);
    return { id: place.id, name: place.friendly_id, lat, lon };
  });
}

const places = readJsonLines<AncientPlace>(`${dir}/data/ancient.jsonl`);
const locations = places.flatMap(locationsOf);
writeFileSync(OPENBIBLE_FILE, formatLocations(locations));
console.log(`${locations.length} Lagen nach ${OPENBIBLE_FILE}`);
