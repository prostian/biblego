# BibleGo – Datenmodell v0.1

JSON Schema (Draft 2020-12) für alle Inhaltsdaten. Fachliche Grundlage: `docs/ANFORDERUNGEN.md`.
Die Schemata sind verbindlich. Wer ein Feld braucht, das hier fehlt, ändert zuerst das Schema (mit Issue), dann die Daten, dann den Code.

## Dateien und Ablage

| Schema | Datendatei (Array) | Inhalt | Anforderung |
|---|---|---|---|
| `book.schema.json` | `data/books.json` | 73 Bücher, Overlay ja/nein | FR-06 |
| `place.schema.json` | `data/places.json` | Orte mit einer oder mehreren Lokalisierungen | FR-02 |
| `event.schema.json` | `data/events.json` | Schlüsselereignisse | FR-01, FR-03, FR-04, FR-18 |
| `story.schema.json` | `data/stories.json` | Erzählstränge (Reisen, Feldzüge, Lebenswege) | FR-08 |
| `route.schema.json` | `data/routes.json` | Linienführung zu Erzählsträngen | FR-07 |
| `stay.schema.json` | `data/stays.json` | Aufenthalte (z. B. Israel in Ägypten) | FR-09 |
| `polity.schema.json` | `data/polities.json` | Politische Einheit in einer Zeitscheibe | FR-31 |
| `map-state.schema.json` | `data/map-states.json` | Kartenstand = Satz von Einheiten | FR-34 |
| `person.schema.json` | `data/persons.json` | Personen (nur Daten) | FR-54 |
| `source.schema.json` | `data/sources.json` | Datenquellen mit Lizenz | NFR-07 |
| `translation.schema.json` | `data/translations.json` | Bibelübersetzungen und ihre Abdeckung | FR-41, FR-44 |
| `water.schema.json` | `data/waters.json` | Gewässernamen der Karte im Atlas-Maßstab | FR-17a |
| `common.schema.json` | – | Gemeinsame Bausteine | – |

Beispieldaten, die gegen alle Schemata validieren: `data/examples/`.

## Grundregeln, die das Schema erzwingt

- **IDs** sind kleingeschriebene Slugs (`fall-samarias`) und ändern sich nie.
- **Deutsch ist Pflicht** in jedem Anzeigetext und nur in **lateinischer Schrift** zulässig (FR-17). Hebräisch, Griechisch, Arabisch werden abgelehnt.
- **Jahre** ohne Jahr 0: `-1` = 1 v. Chr., `1` = 1 n. Chr.
- **Zeitangaben sind Spannen** (`earliest`/`latest`) mit `precision`. `undatable` hat keine Jahre. Die Urgeschichte (Gen 1,1–11,26) ist `symbolic`: Jahre nur zur Einordnung in die Timeline, in der UI als „symbolisch“ gekennzeichnet. Schema: `katholisch`.
- **Orte** haben Kandidaten mit Beleg; `unknown` hat keine Koordinate (kein Platzhalter 0/0).
- **Ereignis mit `place_origin: explicit`** braucht einen Ort. Geerbte Orte werden **berechnet**, nicht gespeichert (FR-04).
- **Parallelberichte** sind ein Ereignis mit mehreren `refs`.
- **Verszählung:** Stellenangaben folgen immer der Zählung des angezeigten Textes: `kjv` (Elberfelder 1905, Standard) oder `vulgate` (Allioli/Arndt und Zusätze zu Ester/Daniel).
- **Schlüsselvers + Spanne:** `key_verse` wird als Text gezeigt, `refs` geben die volle Versspanne der Handlung an (FR-42).
- **Lizenzen** nur aus der Allowlist in `source.schema.json` (NFR-07). Jede Quelle außer `own` hat `version` und `retrieved`; `EuroGeographics-GISCO` ist immer `commercial_use: false`.

## Prüfungen in `npm run validate` (FR-51)

Geprüft werden **`data/`** (echter Bestand) und **`data/examples/`** (Beispieldaten). Fehlen Dateien in `data/` noch (M0), wird nur geprüft, was vorhanden ist – ein leerer Bestand besteht.

### A. Datensatzregeln – immer Fehler, für `data/` und `data/examples/`

1. **Schema:** jede Datei gegen ihr JSON Schema.
2. **Referenzen:** jede `place_id`, `story_id`, `stay_id`, `map_state_id`, `person_ids`, `primary_book`, `refs[].book`, `key_verse.book`, `event_ids`, `polity_ids`, `route_id`, `start_event`, `end_event`, `continues_in`, `valid_from_event`, `translation`, `source_id`, `coverage`, `sourceRef.dataset` existiert im jeweiligen Bestand (`data/` bzw. `data/examples/`). IDs sind je Datei eindeutig, damit jeder Verweis genau ein Ziel hat; namensgleiche Orte (Rama, Kana, Bethsaida …) sind deshalb getrennte Datensätze mit eigener `id`.
3. **Spannen:** `earliest <= latest`.
4. **Katholische Ankerpunkte (FR-03)** – erkannt über die erste Stelle in `refs`:

   | Bereich | Stellen | Erlaubte Datierung |
   |---|---|---|
   | Urgeschichte | Gen 1,1 – 11,26 | `precision: symbolic`, zwischen −2200 und −2101 |
   | Abrahamsgeschichte | Gen 11,27 – 25,11 | Spanne überschneidet −2100 … −1901 |
   | Auszug aus Ägypten | Ex 12,1 – 15,21 | Spanne überschneidet −1300 … −1201 |
   | Salbung Davids | 1 Sam 16,1–13 | Spanne überschneidet −1050 … −951 |

   Außerhalb dieser Bereiche ist `symbolic` nicht zulässig. Reihenfolge: kein Ereignis aus einem späteren Bereich darf vollständig vor einem früheren liegen.
5. **Bibelstellen-Grenzen:** Kapitel ≤ `chapters` des Buchs; `vulgate`-Zählung nur in Bereichen, die eine Übersetzung mit `partial_coverage` abdeckt.
6. **Erzählstränge:** jedes Ereignis steht im `event_ids` seines `story_id`.
7. **Belege:** Jeder Ort und jeder Kandidat mit `confidence: disputed` hat mindestens einen Beleg vom Typ `dataset`, `reference` oder `url` (nicht nur `bible`/`own`).
8. **Quellen:** Jede in `sourceRef.dataset` oder `source_id` genannte Quelle steht in `sources.json` mit einer Lizenz aus der Allowlist. (Dateien werden keiner Einzelquelle zugeordnet; sie sind eigene Zusammenstellungen, deren Einzelangaben belegt sind.)
9. **Koordinaten-Plausibilität:** Kandidaten im Raum 10° W – 65° O, 10° N – 50° N, sonst Warnung.
10. **Schrift:** kein nichtlateinisches Zeichen in `de`-Feldern, `aliases` und `alt_names`.
11. **Volltext-Abgleich:** Kapitel und Verse existieren im Volltext der Übersetzung des Buchs (`data/volltext/<übersetzung>.tsv`); `key_verse` liegt innerhalb einer `refs`-Spanne. Personen und Orte des Ereignisses kommen mit Namen oder Alias in den Stellen vor, am Wortanfang (sonst Warnung, FR-55). Stellen in `vulgate`-Zählung prüft die Regel erst mit dem Volltext von Allioli/Arndt (#35).

### B. Vollständigkeitsregeln – nur für `data/`

Diese Regeln beschreiben den **fertigen** Bestand. Bis zum Release sind sie **Warnungen**; im Produktions-Build für den Release (R-01, #66) sind sie **Fehler**.

12. `books.json` enthält genau 73 Bücher, `canonical_order` lückenlos 1–73.
13. Jedes Buch mit `overlay: true` erreicht mindestens einen Kartenstand.
14. Jedes Buch mit geografischem Inhalt hat mindestens ein Ereignis.

## Reihenfolge und Sortierung

Es gibt kein manuelles Reihenfolgefeld. Chronologisch sortiert wird nach `date.earliest`, bei Gleichstand nach Erzählreihenfolge. Die Erzählreihenfolge ergibt sich aus `primary_book.canonical_order`, dann Kapitel und Vers der ersten Stelle in `refs`.
