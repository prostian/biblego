import { readFileSync } from "node:fs";
import type { Dataset } from "./datenpruefung.ts";

interface Point {
  lat: number;
  lon: number;
}
/** Mögliche Lage eines antiken Orts laut OpenBible. */
export interface Location extends Point {
  id: string;
  name: string;
}
interface Candidate extends Point {
  id: string;
  sources: { dataset?: string }[];
}
interface Place {
  id: string;
  candidates: Candidate[];
  external_ids?: { openbible?: string };
}

export const OPENBIBLE_FILE = "data/ortsdaten/openbible.tsv";
export const MAX_DEVIATION_KM = 10;

/** Eine Zeile je möglicher Lage: OpenBible-ID, Name, Breite, Länge. */
export function formatLocations(locations: Location[]): string {
  return locations
    .map(({ id, name, lat, lon }) => `${[id, name, lat, lon].join("\t")}\n`)
    .join("");
}

/** Lagen je OpenBible-ID aus data/ortsdaten/openbible.tsv. */
export function loadLocations(): Map<string, Location[]> {
  const byId = new Map<string, Location[]>();
  const lines = readFileSync(OPENBIBLE_FILE, "utf8").split(/\r?\n/);
  for (const line of lines.filter(Boolean)) {
    const [id, name, lat, lon] = line.split("\t");
    const location = { id, name, lat: Number(lat), lon: Number(lon) };
    byId.set(id, [...(byId.get(id) ?? []), location]);
  }
  return byId;
}

/** Großkreisentfernung (Haversine). */
export function distanceKm(a: Point, b: Point): number {
  const rad = (degrees: number) => (degrees * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) *
      Math.cos(rad(b.lat)) *
      Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

function placeDeviations(
  place: Place,
  locations: Map<string, Location[]>,
): string[] {
  const openbibleId = place.external_ids?.openbible;
  if (!openbibleId) {
    return place.candidates
      .filter((c) => c.sources.some((s) => s.dataset === "openbible-geocoding"))
      .map(
        (c) =>
          `${place.id}/${c.id}: OpenBible als Beleg, aber keine OpenBible-ID`,
      );
  }
  const known = locations.get(openbibleId);
  if (!known) return [`${place.id}: OpenBible-ID ${openbibleId} unbekannt`];
  return place.candidates.flatMap((candidate) => {
    const km = Math.min(...known.map((l) => distanceKm(candidate, l)));
    if (km <= MAX_DEVIATION_KM) return [];
    const shown = km.toFixed(1).replace(".", ",");
    return [`${place.id}/${candidate.id}: ${shown} km von „${known[0].name}“`];
  });
}

/**
 * Kandidaten, die weiter als 10 km von jeder Lage ihres OpenBible-Orts
 * entfernt sind oder sich nicht abgleichen lassen (FR-02, Erfassungsbericht).
 */
export function openBibleDeviations(dataset: Dataset): string[] {
  const locations = loadLocations();
  const places = (dataset.places ?? []) as Place[];
  return places.flatMap((place) => placeDeviations(place, locations));
}
