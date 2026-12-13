/** Grundpaket (ADR 0001): alles, was Karte und Auswahlliste beim Start brauchen. */
export interface BasePackage {
  /** Nur Bücher, die in `events` vorkommen */
  books: Record<string, { name: string; abbr: string }>;
  /** Nur Orte mit Ereignis und Koordinate */
  places: Place[];
  /** Chronologisch sortiert (src/domain/sortierung.ts) */
  events: EventSummary[];
}

export interface Place {
  id: string;
  name: string;
  lon: number;
  lat: number;
  /** Sicherheit der Lage (FR-14); Orte mit unbekannter Lage fehlen im Grundpaket. */
  confidence: "secure" | "probable" | "disputed";
}

export interface EventSummary {
  id: string;
  title: string;
  place: string;
  category: string;
  book: string;
  /** Erste Stelle aus `refs`, z. B. „2 Samuel 5,6–10“ */
  ref: string;
  /** Zeitspanne als Text, z. B. „nicht datierbar“ */
  time: string;
}

let request: Promise<BasePackage> | undefined;

/** Lädt das Grundpaket einmal; Karte und Auswahlliste teilen es. */
export function loadBasePackage(): Promise<BasePackage> {
  request ??= fetch("/data/grundpaket.json").then((response) =>
    response.json(),
  );
  return request;
}
