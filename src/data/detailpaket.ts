/** Detailpaket (ADR 0001): je Buch, was die Detailansicht über das Grundpaket hinaus braucht. */
export type DetailPackage = Record<string, EventDetail>;

export interface EventDetail {
  summary?: string;
  /** Schlüsselvers als Text mit Stelle und Übersetzung (FR-42) */
  verse: { text: string; ref: string; translation: string };
  /** Alle Stellen der Handlung, bei Parallelberichten mehrere (FR-42) */
  refs: string[];
  /** Sicherheitsstufe des Orts (FR-02); fehlt bei Ereignissen ohne Ort */
  confidence?: string;
  /** Erzählstrang und Stelle des Ereignisses darin, z. B. 3 von 7 */
  story?: { title: string; position: number; count: number };
  /** Belege als Text (FR-05) */
  sources: { place: string[]; date: string[] };
}

const requests = new Map<string, Promise<DetailPackage>>();

/** Lädt das Detailpaket eines Buchs einmal, erst wenn ein Ereignis daraus geöffnet wird. */
export function loadDetails(book: string): Promise<DetailPackage> {
  if (!requests.has(book)) {
    requests.set(
      book,
      fetch(`/data/buch/${book}.json`).then((response) => response.json()),
    );
  }
  return requests.get(book)!;
}
