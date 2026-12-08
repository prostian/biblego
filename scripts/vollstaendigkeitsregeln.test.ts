import { expect, test } from "vitest";
import { loadDataset } from "./datenpruefung.ts";
import { checkCompleteness } from "./vollstaendigkeitsregeln.ts";

test("B12–B14 melden Lücken der Beispieldaten als Warnungen", () => {
  const findings = checkCompleteness(loadDataset("data/examples"));
  expect(findings.every((finding) => finding.warning)).toBe(true);
  expect(findings.map(({ path, message }) => `${path} ${message}`)).toEqual([
    " erwartet 73 Bücher mit canonical_order 1–73",
    "/0 Buch mit overlay erreicht keinen Kartenstand",
    "/1 Buch mit overlay hat kein Ereignis",
    "/1 Buch mit overlay erreicht keinen Kartenstand",
    "/3 Buch mit overlay hat kein Ereignis",
    "/3 Buch mit overlay erreicht keinen Kartenstand",
    "/5 Buch mit overlay hat kein Ereignis",
    "/5 Buch mit overlay erreicht keinen Kartenstand",
  ]);
});

test("ohne books.json gibt es nichts zu prüfen", () => {
  expect(checkCompleteness({ events: [] })).toEqual([]);
});
