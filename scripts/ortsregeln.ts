import type { Dataset, Finding } from "./datenpruefung.ts";

interface SourceRef {
  type: string;
}
interface Candidate {
  lat: number;
  lon: number;
  confidence: string;
  sources: SourceRef[];
}
interface Place {
  confidence: string;
  candidates: Candidate[];
}

const EXTERNAL_SOURCES = ["dataset", "reference", "url"];
const DISPUTED =
  "umstritten, aber ohne Beleg vom Typ dataset, reference oder url";

const hasExternalSource = (sources: SourceRef[]) =>
  sources.some((source) => EXTERNAL_SOURCES.includes(source.type));

function candidateProblems(candidate: Candidate, path: string): Finding[] {
  const problems: Finding[] = [];
  if (
    candidate.confidence === "disputed" &&
    !hasExternalSource(candidate.sources)
  ) {
    problems.push({ file: "places.json", path, message: DISPUTED });
  }
  const { lat, lon } = candidate;
  if (lon < -10 || lon > 65 || lat < 10 || lat > 50) {
    const message = "Koordinate außerhalb 10° W – 65° O, 10° N – 50° N";
    problems.push({ file: "places.json", path, message, warning: true });
  }
  return problems;
}

/** Regeln A7 (Beleg für Umstrittenes) und A9 (Koordinate im Kartenraum). */
export function placeProblems(dataset: Dataset): Finding[] {
  const places = (dataset.places ?? []) as Place[];
  return places.flatMap((place, index) => {
    const problems: Finding[] = [];
    const sources = place.candidates.flatMap((candidate) => candidate.sources);
    if (place.confidence === "disputed" && !hasExternalSource(sources)) {
      problems.push({
        file: "places.json",
        path: `/${index}`,
        message: DISPUTED,
      });
    }
    place.candidates.forEach((candidate, i) =>
      problems.push(
        ...candidateProblems(candidate, `/${index}/candidates/${i}`),
      ),
    );
    return problems;
  });
}
