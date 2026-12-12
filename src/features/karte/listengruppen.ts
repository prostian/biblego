import type { EventSummary } from "../../data/grundpaket";

/** Ab so vielen Einträgen gruppiert die Auswahlliste nach Buch (#17). */
const GROUPING_FROM = 20;

export interface EventGroup {
  /** Fehlt bei kurzen Listen: ein Abschnitt ohne Überschrift */
  book?: string;
  events: EventSummary[];
}

/** Teilt die chronologische Liste in Abschnitte je Buch, ohne die Reihenfolge zu ändern. */
export function groupByBook(events: EventSummary[]): EventGroup[] {
  if (events.length < GROUPING_FROM) return [{ events }];
  const groups: EventGroup[] = [];
  for (const event of events) {
    const last = groups.at(-1);
    if (last?.book === event.book) last.events.push(event);
    else groups.push({ book: event.book, events: [event] });
  }
  return groups;
}
