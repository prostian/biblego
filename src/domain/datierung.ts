interface Dating {
  earliest?: number;
  latest?: number;
  precision: string;
}

/** Jahre ohne Jahr 0: −1 = 1 v. Chr. (schema/README.md) */
const withEra = (year: number) =>
  year < 0 ? `${-year} v. Chr.` : `${year} n. Chr.`;

function span(earliest: number, latest: number): string {
  if (earliest === latest) return withEra(earliest);
  if (latest < 0) return `${-earliest}–${-latest} v. Chr.`;
  if (earliest > 0) return `${earliest}–${latest} n. Chr.`;
  return `${withEra(earliest)} – ${withEra(latest)}`;
}

/** Zeitangabe als Spanne (FR-03); was nur symbolisch datiert ist, sagt das. */
export function formatSpan({ earliest, latest, precision }: Dating): string {
  if (earliest === undefined || latest === undefined) return "nicht datierbar";
  const text = span(earliest, latest);
  return precision === "symbolic" ? `symbolisch ${text}` : text;
}
