import { expect, test } from "vitest";
import { formatOpen, formatReport } from "./bibleland-bericht.ts";

test("Übersicht zählt je Datei übernommen, umgebaut, verworfen", () => {
  const report = formatReport([
    {
      file: "events.json",
      entries: [
        { id: "a", reasons: [] },
        { id: "b", reasons: ["undatable (bibleland: -1000)", "Ort unknown"] },
        { id: "c", reasons: ["keine Bibelstelle"], discarded: true },
      ],
      dropped: "year, section",
    },
  ]);
  expect(report).toContain("| events.json | 1 | 1 | 1 |");
  expect(report).toContain("- events.json: year, section");
  expect(report).toContain("| a | übernommen |  |");
  expect(report).toContain(
    "| b | umgebaut | undatable (bibleland: -1000); Ort unknown |",
  );
  expect(report).toContain("| c | verworfen | keine Bibelstelle |");
});

test("Offen für #36: je Buch, dazu Orte unknown und über 10 km", () => {
  const open = formatOpen(
    [
      { id: "a", book: "gen", reasons: ["undatable (bibleland: -1)"] },
      {
        id: "b",
        book: "gen",
        reasons: ["Ankerpunkt Urgeschichte", "Schlüsselvers vorläufig: fehlt"],
      },
      { id: "c", book: "ex", reasons: ["Ort unknown: bibleland ohne Ort"] },
      { id: "d", reasons: ["keine Bibelstelle"], discarded: true },
    ],
    [
      { id: "eden", reasons: ["unknown: in bibleland symbolisch"] },
      {
        id: "elim",
        reasons: ["OpenBible a1 „Elim“, 17,0 km (über 10 km, prüfen)"],
      },
      { id: "dan", reasons: ["OpenBible a2 „Dan“, 0,1 km"] },
    ],
  );
  expect(open).toContain("| gen | 2 | 1 | 1 | 0 |");
  expect(open).toContain("| ex | 1 | 0 | 0 | 1 |");
  expect(open).toContain("Orte unknown 1: eden");
  expect(open).toContain("Orte mit Abweichung über 10 km 1: elim");
});
