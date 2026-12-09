import type { BibleRef } from "../src/domain/bibelstelle.ts";
import { anchorProblem } from "./ankerpunkte.ts";
import type { Dataset, Finding } from "./datenpruefung.ts";

interface EventRecord {
  id: string;
  refs: BibleRef[];
  date: { earliest?: number; latest?: number; precision: string };
  story_id: string;
}
interface Story {
  id: string;
  event_ids: string[];
}

/** Regeln A4 (katholische Ankerpunkte) und A6 (Ereignis im Erzählstrang). */
export function eventProblems(dataset: Dataset): Finding[] {
  const events = (dataset.events ?? []) as EventRecord[];
  const stories = (dataset.stories ?? []) as Story[];
  const storyEvents = new Map(
    stories.map((story) => [story.id, story.event_ids]),
  );
  return events.flatMap((event, index) => {
    const problems: Finding[] = [];
    const anchor = anchorProblem(event.refs[0], event.date);
    if (anchor)
      problems.push({
        file: "events.json",
        path: `/${index}/date`,
        message: anchor,
      });
    if (!storyEvents.get(event.story_id)?.includes(event.id)) {
      const message = `fehlt in event_ids von „${event.story_id}“`;
      problems.push({
        file: "events.json",
        path: `/${index}/story_id`,
        message,
      });
    }
    return problems;
  });
}
