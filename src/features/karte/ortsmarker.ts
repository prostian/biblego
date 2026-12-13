import type { BasePackage, EventSummary, Place } from "../../data/grundpaket";
import type { PlaceMarker } from "../../map/marker";

const spot = ({ lon, lat }: Place) => `${lon},${lat}`;

/** Die unsicherste Lage der Orte an einer Stelle: Nichts wirkt sicherer, als es ist (FR-14). */
const weakest = (here: Place[]) =>
  (["disputed", "probable", "secure"] as const).find((level) =>
    here.some(({ confidence }) => confidence === level),
  )!;

/** Der Ort `id` und alle Orte mit derselben Koordinate in den Daten */
export function placesAt(id: string, places: Place[]): Place[] {
  const place = places.find((candidate) => candidate.id === id);
  return place ? places.filter((other) => spot(other) === spot(place)) : [];
}

/** Ereignisse an der Stelle des Orts `id`, in der Reihenfolge des Grundpakets */
export function eventsAt(
  id: string,
  { places, events }: Pick<BasePackage, "places" | "events">,
): EventSummary[] {
  const ids = placesAt(id, places).map((place) => place.id);
  return events.filter(({ place }) => ids.includes(place));
}

/**
 * Ein Marker je Stelle mit der Zahl der Ereignisse dort (FR-12). Orte mit
 * derselben Koordinate teilen sich einen Marker, sonst ließe sich einer nie
 * antippen. Haben alle Ereignisse dort dieselbe Kategorie, zeigt er deren
 * Symbol, sonst das neutrale (#55). Ein Filter gibt einfach weniger Ereignisse herein.
 */
export function placeMarkers({
  places,
  events,
}: Pick<BasePackage, "places" | "events">): PlaceMarker[] {
  const seen = new Set<string>();
  return places.flatMap(({ id, lon, lat }) => {
    const shared = placesAt(id, places);
    if (seen.has(shared[0].id)) return [];
    seen.add(shared[0].id);
    const here = eventsAt(id, { places, events });
    if (here.length === 0) return [];
    const categories = new Set(here.map(({ category }) => category));
    const symbol = categories.size === 1 ? here[0].category : "gemischt";
    const confidence = weakest(shared);
    return [{ id, lon, lat, count: here.length, symbol, confidence }];
  });
}
