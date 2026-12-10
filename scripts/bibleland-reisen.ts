/** Reisen aus bibleland → Erzählstränge und Routen (#56). */
import type { Entry } from "./bibleland-bericht.ts";

export interface BiblelandJourney {
  id: string;
  title: string;
  personIds: string[];
  routeCertainty: string;
  legs: { eventId?: string }[];
}
interface EventRecord {
  id: string;
  primary_book: string;
  story_id: string;
}

/** „hoch“ ist kein Beleg; secure vergibt erst #36 mit Beleg. */
const CERTAINTY: Record<string, string> = {
  hoch: "probable",
  mittel: "probable",
  niedrig: "reconstructed",
};

const kindOf = (journey: BiblelandJourney) =>
  /feldz/i.test(journey.title) ? "campaign" : "journey";

function journeyReasons(journey: BiblelandJourney, fromLegs: string[]) {
  const reasons = ["Erzählstrang und Route, Verlauf aus den Stationen"];
  const withoutEvent = journey.legs.filter((leg) => !leg.eventId).length;
  if (withoutEvent > 0) {
    reasons.push(
      `${withoutEvent} von ${journey.legs.length} Etappen ohne Ereignis entfallen`,
    );
  }
  if (fromLegs.length > 0) {
    reasons.push(`aus Etappen ergänzt: ${fromLegs.join(", ")}`);
  }
  if (kindOf(journey) === "campaign") {
    reasons.push("campaign: Titel nennt einen Feldzug");
  }
  if (journey.routeCertainty === "hoch") {
    reasons.push("probable: bibleland „hoch“ ohne Beleg");
  }
  return reasons;
}

/**
 * Reise je Ereignis-ID: aus journeyId, sonst aus den Etappen der Reise,
 * denn manche Reisen verweisen nur dort auf ihre Ereignisse.
 */
export function assignJourneys(
  journeys: BiblelandJourney[],
  events: { id: string; journeyId?: string }[],
): { storyOf: Map<string, string>; entries: Entry[] } {
  const storyOf = new Map<string, string>();
  for (const { id, legs } of journeys) {
    for (const { eventId } of legs) if (eventId) storyOf.set(eventId, id);
  }
  const fromLegs = new Set(storyOf.keys());
  for (const { id, journeyId } of events) {
    if (!journeyId) continue;
    storyOf.set(id, journeyId);
    fromLegs.delete(id);
  }
  const entries = journeys.map((journey) => ({
    id: journey.id,
    reasons: journeyReasons(
      journey,
      [...fromLegs].filter((id) => storyOf.get(id) === journey.id),
    ),
  }));
  return { storyOf, entries };
}

function toStory(
  events: EventRecord[],
  journey: BiblelandJourney | undefined,
  bookNames: Map<string, string>,
) {
  const [{ story_id, primary_book }] = events;
  const event_ids = events.map((event) => event.id);
  if (!journey) {
    const title = { de: `${bookNames.get(primary_book)} (vorläufig)` };
    return { id: story_id, title, kind: "episode", event_ids };
  }
  return {
    id: journey.id,
    title: { de: journey.title },
    kind: kindOf(journey),
    event_ids,
    route_id: journey.id,
    ...(journey.personIds.length > 0 && { person_ids: journey.personIds }),
  };
}

/**
 * Je story_id ein Erzählstrang mit den Ereignissen in der übergebenen
 * Reihenfolge; Reisen werden Erzählstrang und Route, die übrigen Ereignisse
 * bilden je Buch einen vorläufigen Erzählstrang.
 */
export function buildStories(
  journeys: BiblelandJourney[],
  events: EventRecord[],
  bookNames: Map<string, string>,
) {
  const byStory = new Map<string, EventRecord[]>();
  for (const event of events) {
    byStory.set(event.story_id, [
      ...(byStory.get(event.story_id) ?? []),
      event,
    ]);
  }
  const journeyById = new Map(journeys.map((journey) => [journey.id, journey]));
  const stories = [...byStory].map(([id, ofStory]) =>
    toStory(ofStory, journeyById.get(id), bookNames),
  );
  const routes = journeys
    .filter((journey) => byStory.has(journey.id))
    .map((journey) => ({
      id: journey.id,
      kind: kindOf(journey),
      certainty: CERTAINTY[journey.routeCertainty],
    }));
  return { stories, routes };
}
