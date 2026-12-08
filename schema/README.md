# BibleGo – Datenmodell v0.1

JSON Schema (Draft 2020-12) für alle Inhaltsdaten. Fachliche Grundlage: `docs/ANFORDERUNGEN.md`.
Die Schemata sind verbindlich. Wer ein Feld braucht, das hier fehlt, ändert zuerst das Schema (mit Issue), dann die Daten, dann den Code.

## Dateien und Ablage

| Schema | Datendatei (Array) | Inhalt | Anforderung |
|---|---|---|---|
| `book.schema.json` | `data/books.json` | 73 Bücher, Zeitspanne, Overlay ja/nein | FR-06, FR-25 |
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
| `common.schema.json` | – | Gemeinsame Bausteine | – |

Beispieldaten, die gegen alle Schemata validieren: `data/examples/`.

## Grundregeln, die das Schema erzwingt

- **IDs** sind kleingeschriebene Slugs (`fall-samarias`) und ändern sich nie.
- **Deutsch ist Pflicht** in jedem Anzeigetext und nur in **lateinischer Schrift** zulässig (FR-17). Hebräisch, Griechisch, Arabisch werden abgelehnt.
- **Jahre** ohne Jahr 0: `-1` = 1 v. Chr., `1` = 1 n. Chr.
- **Zeitangaben sind Spannen** (`earliest`/`latest`) mit `precision`. `undatable` hat keine Jahre. Gen 1–11 ist `symbolic`: Jahre nur zur Einordnung in die Timeline, in der UI als „symbolisch“ gekennzeichnet. Schema: `katholisch`.
- **Orte** haben Kandidaten mit Beleg; `unknown` hat keine Koordinate (kein Platzhalter 0/0).
- **Ereignis mit `place_origin: explicit`** braucht einen Ort. Geerbte Orte werden **berechnet**, nicht gespeichert (FR-04).
- **Parallelberichte** sind ein Ereignis mit mehreren `refs`.
- **Schlüsselvers + Spanne:** `key_verse` wird als Text gezeigt, `refs` geben die volle Versspanne der Handlung an (FR-42).
- **Lizenzen** nur aus der Allowlist in `source.schema.json` (NFR-07).

## Prüfungen, die das Schema nicht leisten kann (Pflicht in `npm run validate`, FR-51)

1. **Referenzen:** jede `place_id`, `story_id`, `stay_id`, `map_state_id`, `person_ids`, `primary_book`, `refs[].book`, `event_ids`, `polity_ids`, `route_id`, `start_event`, `end_event`, `valid_from_event`, `translation`, `source_id`, `dataset` existiert.
2. **Spannen:** `earliest <= latest`.
3. **Katholische Ankerpunkte (FR-03):** Ereignisse der Abrahamsgeschichte liegen im 21.–20. Jh. v. Chr., der Auszug im 13. Jh. v. Chr., die Salbung Davids um 1000 v. Chr.; Gen 1–11 ist `symbolic` und liegt zwischen 2200 und 2101 v. Chr., also vor dem ersten Abraham-Ereignis. Kein Ereignis widerspricht der Reihenfolge Abraham → Auszug → David.
4. **Bibelstellen** liegen innerhalb der Kapitelzahl des Buchs; `vulgate`-Zählung nur in Bereichen, die eine Übersetzung mit `partial_coverage` abdeckt.
5. **Schlüsselvers:** `key_verse` liegt innerhalb einer der `refs` des Ereignisses.
6. **Erzählstränge:** jedes Ereignis gehört zu genau einem primären Strang (`story_id`) und steht in dessen `event_ids`.
7. **Bücher:** genau 73 Einträge, `canonical_order` lückenlos 1–73; Bücher mit `overlay: true` haben mindestens einen erreichbaren Kartenstand.
8. **Quellen:** `disputed`-Orte haben mindestens einen Beleg außer `bible`/`own`; jede Datei unter `data/` gehört zu einer Quelle aus `sources.json`.
9. **Koordinaten-Plausibilität:** Kandidaten liegen im Raum 10° W – 65° O, 10° N – 50° N (sonst Warnung).
10. **Schrift:** kein nichtlateinisches Zeichen in `de`-Feldern und `aliases` (zusätzlich zum Schema-Muster, als lesbare Fehlermeldung).

## Reihenfolge und Sortierung

Es gibt kein manuelles Reihenfolgefeld. Chronologisch sortiert wird nach `date.earliest`, bei Gleichstand nach Erzählreihenfolge. Die Erzählreihenfolge ergibt sich aus `primary_book.canonical_order`, dann Kapitel und Vers der ersten Stelle in `refs`.
