/** Bericht zur Übernahme aus bibleland (#56): je Datensatz Status und Grund. */

/** Ohne Gründe übernommen, mit Gründen umgebaut, mit discarded verworfen. */
export interface Entry {
  id: string;
  reasons: string[];
  discarded?: boolean;
  /** Buch des Ereignisses, für die Übersicht „Offen für #36“. */
  book?: string;
}
export interface FileReport {
  file: string;
  entries: Entry[];
  dropped: string;
}

const STATUSES = ["übernommen", "umgebaut", "verworfen"] as const;
/** Gründe, die #36 buchweise abarbeitet. */
const OPEN = ["undatable", "Schlüsselvers vorläufig", "Ort unknown"];

function statusOf(entry: Entry): (typeof STATUSES)[number] {
  if (entry.discarded) return "verworfen";
  return entry.reasons.length > 0 ? "umgebaut" : "übernommen";
}

const row = (cells: (string | number)[]) => `| ${cells.join(" | ")} |`;
const table = (head: string[], rows: (string | number)[][]) =>
  [row(head), row(head.map(() => "---")), ...rows.map(row)].join("\n");

function overview(files: FileReport[]): string {
  const rows = files.map(({ file, entries }) => [
    file,
    ...STATUSES.map((s) => entries.filter((e) => statusOf(e) === s).length),
  ]);
  const dropped = files.map(({ file, dropped }) => `- ${file}: ${dropped}`);
  return [
    "## Übersicht",
    table(["Datei", ...STATUSES], rows),
    "Verworfene Felder:",
    dropped.join("\n"),
  ].join("\n\n");
}

function details({ file, entries }: FileReport): string {
  const rows = entries.map((e) => [e.id, statusOf(e), e.reasons.join("; ")]);
  return `### ${file}\n\n${table(["id", "Status", "Grund"], rows)}`;
}

/** Übersicht und je Datei eine Zeile je Datensatz. */
export function formatReport(files: FileReport[]): string {
  return [overview(files), "## Datensätze", ...files.map(details)].join("\n\n");
}

function idsWith(entries: Entry[], text: string): string {
  const ids = entries
    .filter((e) => e.reasons.some((r) => r.includes(text)))
    .map((e) => e.id);
  return `${ids.length}: ${ids.join(", ")}`;
}

/**
 * Je Buch die Ereignisse und wie viele davon einen offenen Grund haben;
 * dazu die Orte ohne Lage und mit Abweichung über 10 km.
 */
export function formatOpen(events: Entry[], places: Entry[]): string {
  const books = [...new Set(events.flatMap((e) => e.book ?? []))];
  const rows = books.map((book) => {
    const ofBook = events.filter((e) => e.book === book);
    const counts = OPEN.map(
      (label) =>
        ofBook.filter((e) => e.reasons.some((r) => r.startsWith(label))).length,
    );
    return [book, ofBook.length, ...counts];
  });
  return [
    "## Offen für #36",
    table(["Buch", "Ereignisse", ...OPEN], rows),
    `Orte unknown ${idsWith(places, "unknown")}`,
    `Orte mit Abweichung über 10 km ${idsWith(places, "über 10 km")}`,
  ].join("\n\n");
}
