/** Orte aus bibleland → places mit Kandidat aus OpenBible (#56). */
import type { Entry } from "./bibleland-bericht.ts";
import { distanceKm, MAX_DEVIATION_KM, type Location } from "./openbible.ts";

export interface BiblelandPlace {
  id: string;
  name: string;
  aliases: string[];
  lat: number;
  lng: number;
  type: string;
  locationCertainty?: string;
  modernName?: string;
}
interface Indexed {
  location: Location;
  key: string;
}
interface Match extends Indexed {
  km: number;
  rank: number;
}

const TYPE: Record<string, string> = {
  stadt: "city",
  berg: "mountain",
  gewaesser: "water",
};
/**
 * Ohne Angabe gilt probable: Keine Angabe belegt keine gesicherte Lage.
 * secure vergibt erst #36 mit Beleg.
 */
const CONFIDENCE: Record<string, string> = {
  mittel: "probable",
  niedrig: "disputed",
  symbolisch: "unknown",
};
/** Deutsche Namen, die die Angleichung nicht auf den Namen bei OpenBible bringt. */
const EXONYMS: Record<string, string> = {
  Antiochia: "Antioch",
  Athen: "Athens",
  Betanien: "Bethany",
  "Galiläisches Meer": "Sea of Galilee",
  Guthafen: "Fair Havens",
  Joppe: "Joppa",
  Kalach: "Calah",
  "Kir-Heres": "Kir-hareseth",
  Milet: "Miletus",
  Ölberg: "Mount of Olives",
  Pergamon: "Pergamum",
  Rom: "Rome",
  "Seleukia Pieria": "Seleucia",
  "Totes Meer": "Salt Sea",
  Tyrus: "Tyre",
};
const MIN_FUZZY_LENGTH = 5;

/**
 * Gleicht deutsche und englische Schreibweisen an, z. B. „Berg Karmel“ und
 * „Mount Carmel“ oder „Beerscheba“ und „Beersheba 1“.
 */
export function nameKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/^berg /, "mount ")
    .replace(/^tal /, "valley of ")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/ \d+$/, "")
    .replace(/sch/g, "sh")
    .replace(/[kq]/g, "c")
    .replace(/z/g, "s")
    .replace(/ph/g, "f")
    .replace(/[jy]/g, "i")
    .replace(/[^a-gi-z]/g, "")
    .replace(/(.)\1+/g, "$1");
}

/** „Ramot in Gilead“ → „Ramot Gilead“ */
const fullName = (name: string) => name.replace(/ in /, " ");
/** „Ramot in Gilead“ → „Ramot“, „Cäsarea am Meer“ → „Cäsarea“ */
const shortName = (name: string) => name.split(/ (?:am|auf|der|in) /)[0];

/**
 * Schlüssel in der Rangfolge: voller Hauptname, kurzer Hauptname, Namen aus
 * EXONYMS, Aliase.
 */
function keyTiers(place: BiblelandPlace): Set<string>[] {
  const names = [place.name, ...place.aliases];
  const exonyms = names.flatMap((name) => EXONYMS[shortName(name)] ?? []);
  const { aliases } = place;
  return [
    [fullName(place.name)],
    [shortName(place.name)],
    exonyms,
    [...aliases.map(fullName), ...aliases.map(shortName)],
  ].map((tier) => new Set(tier.map(nameKey)));
}

/** Unterscheiden sich die Schlüssel um höchstens einen Buchstaben? */
function nearlyEqual(a: string, b: string): boolean {
  if (Math.min(a.length, b.length) < MIN_FUZZY_LENGTH) return false;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const tail = (s: string, skip: number) => s.slice(i + skip);
  return (
    tail(a, 1) === tail(b, 1) ||
    tail(a, 1) === tail(b, 0) ||
    tail(a, 0) === tail(b, 1)
  );
}

/** Rang nach keyTiers; danach der Hauptname mit einem abweichenden Buchstaben. */
function rank(key: string, tiers: Set<string>[]): number {
  const exact = tiers.findIndex((tier) => tier.has(key));
  if (exact >= 0) return exact;
  const [full, short] = tiers;
  const near = [...full, ...short].some((k) => nearlyEqual(k, key));
  return near ? tiers.length : Infinity;
}

/**
 * Zuordnung über Namen. Weiter als 10 km darf nur der volle Hauptname
 * zuordnen, und nur, wenn er genau eine OpenBible-ID trifft. Sonst entscheidet
 * die Nähe.
 */
function findMatch(place: BiblelandPlace, index: Indexed[]): Match | undefined {
  const point = { lat: place.lat, lon: place.lng };
  const tiers = keyTiers(place);
  const matches = index
    .map((entry) => ({ ...entry, rank: rank(entry.key, tiers) }))
    .filter((entry) => entry.rank < Infinity)
    .map((entry) => ({ ...entry, km: distanceKm(point, entry.location) }));
  const mainIds = new Set(
    matches.filter((m) => m.rank === 0).map((m) => m.location.id),
  );
  return matches
    .filter(
      (m) => m.km <= MAX_DEVIATION_KM || (m.rank === 0 && mainIds.size === 1),
    )
    .sort((a, b) => a.rank - b.rank || a.km - b.km)[0];
}

const formatKm = (km: number) => `${km.toFixed(1).replace(".", ",")} km`;

function matchReason(match: Match, index: Indexed[]): string {
  const { id, name } = match.location;
  const count = index.filter((entry) => entry.location.id === id).length;
  const many = count > 1 ? `, nächste von ${count} Lagen` : "";
  const far = match.km > MAX_DEVIATION_KM ? " (über 10 km, prüfen)" : "";
  return `OpenBible ${id} „${name}“${many}, ${formatKm(match.km)}${far}`;
}

/** Ohne Zuordnung unknown ohne Kandidat; mit Zuordnung die Lage aus OpenBible. */
function placeRecord(
  place: BiblelandPlace,
  match: Match | undefined,
  confidence: string,
) {
  const base = {
    id: place.id,
    name: { de: place.name },
    ...(place.aliases.length > 0 && { aliases: place.aliases }),
    type: TYPE[place.type] ?? "region",
  };
  const modern = place.modernName && { modern_name: { de: place.modernName } };
  if (!match)
    return { ...base, confidence: "unknown", candidates: [], ...modern };
  const { id, lat, lon } = match.location;
  const sources = [
    { type: "dataset", dataset: "openbible-geocoding", record: id },
  ];
  return {
    ...base,
    confidence,
    primary_candidate: "openbible",
    candidates: [{ id: "openbible", lat, lon, confidence, sources }],
    ...modern,
    external_ids: { openbible: id },
  };
}

function convertPlace(place: BiblelandPlace, index: Indexed[]) {
  const confidence = CONFIDENCE[place.locationCertainty ?? ""] ?? "probable";
  const match = confidence === "unknown" ? undefined : findMatch(place, index);
  const symbolic = confidence === "unknown";
  const reason = match
    ? matchReason(match, index)
    : `unknown: ${symbolic ? "in bibleland symbolisch" : "keine OpenBible-Zuordnung"}`;
  const unrated = match && !place.locationCertainty;
  return {
    record: placeRecord(place, match, confidence),
    entry: {
      id: place.id,
      reasons: unrated ? [reason, "probable: bibleland ohne Angabe"] : [reason],
    },
  };
}

export function convertPlaces(
  places: BiblelandPlace[],
  locations: Location[],
): { records: object[]; entries: Entry[] } {
  const index = locations.map((location) => ({
    location,
    key: nameKey(location.name),
  }));
  const results = places.map((place) => convertPlace(place, index));
  return {
    records: results.map((result) => result.record),
    entries: results.map((result) => result.entry),
  };
}
