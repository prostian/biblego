# BibleGo – Regeln für die Entwicklung

BibleGo ist eine Website, die biblische Ereignisse auf einer Karte zeigt, wo sie laut Erzählung stattfanden – mit Timeline, Buchfilter, Erzählsträngen, historischem Grenzen-Overlay und Bibeltext. Sie ersetzt das Vorgängerprojekt bibleland (biblego.info), das nicht mehr wartbar war.

## Wo die Anforderungen stehen

- `docs/ANFORDERUNGEN.md` – Anforderungsdokument mit allen Entscheidungen. Maßgeblich.
- GitHub Issues in prostian/biblego – je Anforderung ein Issue (FR-xx, NFR-xx) mit Akzeptanzkriterien.
- `schema/` – verbindliches Datenmodell; `schema/README.md` erklärt Regeln und Pflichtprüfungen.
- `docs/mockups/` – Stakeholder-Mock-ups. Maßgeblich für Overlay-Darstellung und Ereignissymbole, **nicht** für die Basiskarte.

Arbeite nur an Dingen, für die es ein Issue gibt. Fehlt eines, frage nach, statt Funktionen zu erfinden.

## Vorgehen: Schritt für Schritt nach den Issues

Umgesetzt wird **ausschließlich Issue für Issue**, in der festgelegten Reihenfolge – nicht nach eigenem Ermessen, nicht mehrere Dinge gleichzeitig.

1. **Reihenfolge:** Meilensteine nacheinander (M0 → M1 → M2 → M3 → M4). Innerhalb eines Meilensteins zuerst Issues, deren Abhängigkeiten (Zeile „Abhängig von" im Issue) erledigt sind. Issues im Meilenstein „Später" werden nicht angefasst.
2. **Ein Issue = ein Branch = ein Pull Request.** Branch von `dev` abzweigen, Name `<issue-nummer>-<kurzname>`, z. B. `57-projektgeruest`. Pull Request **gegen `dev`**, verlinkt das Issue (`Closes #57`).
   **`main` wird bis zum Release nicht verändert** – ein Merge nach `main` rollt auf biblego.info aus und würde einen unfertigen Stand veröffentlichen. `dev` → `main` nur mit R-01 (#66) und nur auf ausdrückliche Anweisung des Stakeholders.
3. **Vor dem Start:** Issue, betroffene Abschnitte in `docs/ANFORDERUNGEN.md`, ADR und Schema lesen. Ist etwas unklar oder widersprüchlich, **nachfragen statt annehmen** – die Frage als Kommentar ins Issue schreiben und auf Antwort warten.
4. **Umfang:** genau das, was die Akzeptanzkriterien verlangen. Nichts vorziehen, was ein späteres Issue regelt; keine Funktionen ohne Issue. Fällt dabei etwas Nötiges auf, das nirgends steht: neues Issue vorschlagen, nicht nebenbei einbauen.
5. **Kleine Schritte:** Innerhalb eines Issues in nachvollziehbaren Commits arbeiten; jeder Commit baut und besteht die Prüfungen.
6. **Abschluss:** Im Pull Request jedes Akzeptanzkriterium abhaken und kurz belegen (Test, Screenshot im mobilen Viewport, Messwert). Erst wenn alle erfüllt sind und die CI grün ist, gilt das Issue als fertig.
7. **Dann erst das nächste Issue.** Kein neues Issue beginnen, solange der Pull Request des vorigen offen ist – außer der Stakeholder sagt ausdrücklich etwas anderes. Pull Requests mergt nur der Stakeholder. Claude Code mergt nie selbst, auch nicht nach `dev`.
8. **Meilenstein-Abnahme:** Sind alle Issues eines Meilensteins erledigt, den Stand auf der **Staging-Adresse** (IONOS-Staging-Deployment des Branches `dev`) prüfen und dem Stakeholder mit Link zur Abnahme melden. Er testet auf seinen Geräten (Galaxy S25, iPhone 15+). Der nächste Meilenstein beginnt erst nach seiner Freigabe.

## Nicht verhandelbar

1. **Mobile first** (NFR-08). Jede Oberfläche zuerst für 360 × 640 px entwerfen, bei 320 px voll bedienbar, einhändig bedienbar, Touch-Ziele ≥ 44 px, keine Funktion nur über Hover, Rechtsklick oder Tastatur. Tests laufen standardmäßig im mobilen Viewport. Desktop nutzt dieselben Komponenten.
   **Leichtgewichtig:** muss ab Galaxy S10, iPhone 11 und auf älteren Laptops flüssig laufen (NFR-01) – geprüft in der CI mit CPU-Drosselung. Abnahmegeräte des Stakeholders sind Galaxy S25 und iPhone 15+.
2. **Nur freie Daten** (NFR-07). Jede Datenquelle steht in `data/sources.json` mit einer Lizenz aus der Allowlist. Keine Inhalte ohne geklärte Herkunft, nichts Kostenpflichtiges.
3. **Kartenbeschriftung deutsch und nur lateinische Schrift** (FR-17). Beschriftet wird **nur** mit `name:de` oder eigenen Daten; kein Ausweichen auf `name:latin`, `name:en` oder den lokalen Namen. Fehlt ein deutscher Name, entfällt die Beschriftung; ist der Name für die Orientierung wichtig (große Stadt, Meer, Fluss), wird er in den eigenen Daten nachgetragen (#121). Keine Verwaltungsgrenzen unterhalb der Staatsebene.
4. **Zeitangaben sind Spannen**, katholische Chronologie (FR-03). Keine Scheingenauigkeit: Unsicheres wird als unsicher angezeigt.
5. **Bibeltext:** Elberfelder 1905 für 66 Bücher, Allioli/Arndt 1914 für die deuterokanonischen Bücher und die Zusätze zu Ester/Daniel (FR-40, FR-44). 73 Bücher.
6. **Keine Anfragen an fremde Server** (NFR-11). Schriften, Kacheln, Relief, Symbole und Bibeltext kommen von biblego.info. Keine Cookies, kein Cookie-Banner.
7. **Gestaltung: klassischer Bibelatlas** (NFR-10): Papierton, Schummerung, Serifenschrift für Karte und Überschriften. Lesbarkeit geht vor Anmutung.
8. **URL-Pfade auf Deutsch**: `/ereignis/<id>`, `/ort/<id>`, `/buch/<id>`, `/erzaehlung/<id>`. Alte bibleland-Pfade dürfen nie 404 liefern (FR-15).
9. **Anrede: Die Seite duzt.** Wo es ohne Anrede kürzer geht („Ort wählen“), ohne Anrede.

## Inhalte erstellen (FR-55)

Claude Code erstellt den Erstbestand allein, ohne menschliche Redaktion. Deshalb gilt:
- Zusammenfassungen geben nur wieder, was der Text erzählt. Keine Deutung, keine Wertung, keine Aussage über Historizität.
- Jede Koordinate, Datierung und Grenze hat einen Beleg. Was sich nicht belegen lässt, wird `unknown` bzw. `undatable` – nie geschätzt.
- Nur Schlüsselereignisse (FR-01). Parallelberichte sind ein Ereignis mit mehreren Stellen.
- Je Ereignis: Versspanne der Handlung in `refs`, Schlüsselvers in `key_verse`.
- Erfassung buchweise, je Buch ein Pull Request mit Bericht (Anzahl, offene `unknown`-Fälle, Abweichungen zu OpenBible).

## Technik (ADR 0001)

- **Vue 3 + Vite + TypeScript**, Ausgabe nach `./dist`. Architektur siehe `docs/adr/0001-architektur.md`.
- **Nur Composition API mit `<script setup lang="ts">`.** Keine Options API, kein `defineComponent` mit Options-Objekt.
- **Kein globaler Store** (kein Pinia, kein Vuex). Zustand steht in der URL (Vue Router); Feature-Logik als Composables.
- **MapLibre GL JS 6** nur in `src/map/` importieren.
- Ordner: `src/app`, `src/features/<feature>`, `src/map`, `src/domain`, `src/data`, `src/ui`. Features importieren nie aus anderen Features; `domain/` ohne UI- und Browser-Abhängigkeiten.
- Abgeleitete Felder (geerbter Ort, Reihenfolge, Kartenstand, Nummerierung) werden im Build berechnet, nicht im Browser.

## Ordnerstruktur

Jede Datei hat **genau einen erkennbaren Platz**. Wer eine Funktion sucht, findet sie über den Ordnernamen.

```
biblego/
├── src/
│   ├── app/              Einstieg, Routing, Grundlayout, Bottom-Sheet-Gerüst
│   ├── features/
│   │   └── <feature>/    karte, overlay, timeline, buch, erzaehlung, detail, seiten
│   ├── map/              einzige Stelle mit MapLibre-Import
│   ├── domain/           reine Fachlogik: datierung, ortsvererbung, bibelstelle, kartenstand, sortierung
│   ├── data/             Laden der Datenpakete
│   └── ui/               gemeinsame Bausteine (BottomSheet, Schaltflächen, Symbole)
├── data/                 Inhalte (JSON), validiert gegen schema/
│   └── examples/         Beispieldaten für Tests
├── schema/               JSON Schemas (verbindliches Datenmodell)
├── scripts/              Build-Skripte: validate, build-data, karten
├── tests/e2e/            Playwright-Tests (mobil als Standard)
├── public/               .htaccess, Web-App-Manifest, statische Dateien
├── docs/                 ANFORDERUNGEN.md, adr/, mockups/, design.md, scope.md, redaktionsrichtlinien.md
└── .github/              Workflows, Pull-Request-Vorlage
```

Regeln:
- **Keine Sammelordner** wie `utils/`, `helpers/`, `misc/`, `common/`, `shared/`, `lib/`. Fachlogik gehört nach `src/domain/`, wiederverwendbare Oberfläche nach `src/ui/`, alles andere in das Feature, das es braucht.
- **Feature-Ordner bleiben flach.** Unterordner erst, wenn ein Feature mehr als etwa acht Dateien hat – und dann nach Teilfunktion, nicht nach Dateityp (kein `components/`, `composables/` innerhalb eines Features).
- **Ein Feature hat einen Einstieg:** `src/features/<feature>/index.ts` exportiert, was `src/app/` braucht. Andere Dateien des Features sind intern.
- **Unit-Tests liegen neben der getesteten Datei** (`datierung.ts` → `datierung.test.ts`). E2E-Tests in `tests/e2e/`.
- **Dateinamen:** Vue-Komponenten in PascalCase (`EreignisDetail.vue`), Composables mit `use` (`useBuchansicht.ts`), übrige Dateien in Kleinbuchstaben mit Bindestrich (`build-data.ts`).
- **Sprache der Namen:** Ordner, Dateien und Fachbegriffe deutsch wie in ADR und Issues (`erzaehlung`, `kartenstand`); Bezeichner im Code englisch; Datenfelder genau wie im Schema. Ein Begriff wird nie in zwei Sprachen verwendet.
- **Neue Ordner auf oberster Ebene oder in `src/`** nur mit Begründung im Pull Request.
- Erzeugtes gehört nicht ins Repo: `dist/`, Kartendateien (Ablage laut Spike #63), Testberichte.

## Clean Code und so wenig Code wie möglich

Ziel ist der **kürzeste gut lesbare** Code. bibleland wurde unwartbar, weil Code schneller wuchs als nötig. Deshalb:

- **Erst prüfen, dann schreiben.** Kann es die Plattform, Vue, MapLibre oder eine bestehende Funktion im Repo schon? Dann das verwenden, nichts nachbauen.
- **Nichts auf Vorrat (YAGNI).** Keine Abstraktion, Option, Konfiguration oder Erweiterungsstelle, die kein Issue verlangt.
- **Einfach vor clever (KISS).** Die direkteste Lösung, die die Akzeptanzkriterien erfüllt. Aber kein Code-Golf: keine verschachtelten Ternaries, keine schwer lesbaren Einzeiler.
- **Eine Aufgabe je Funktion und Komponente.** Funktionen möglichst unter 30 Zeilen; früh zurückkehren statt tief verschachteln.
- **Keine Duplikation (DRY) – mit Augenmaß.** Gemeinsames erst ab der dritten Wiederholung herausziehen; zwei ähnliche Stellen sind billiger als eine falsche Abstraktion.
- **Namen statt Kommentare.** Bezeichner erklären das *Was*; Kommentare nur für das *Warum*.
- **Kein toter Code:** keine auskommentierten Blöcke, keine ungenutzten Funktionen, Exporte, Abhängigkeiten oder Dateien.
- **Beim Ändern vereinfachen.** Bestehenden Code verbessern, statt daneben neuen zu bauen. Ein guter Pull Request entfernt oft mehr Zeilen, als er hinzufügt.
- **Vor dem Commit selbst prüfen:** Geht das kürzer, ohne an Lesbarkeit zu verlieren? Wenn ja, kürzen.

Automatisch geprüft (ESLint, CI):

| Regel | Grenze |
|---|---|
| `max-lines` je Datei (auch `.vue`) | 250 |
| `max-lines-per-function` | 40 |
| `complexity` | 10 |
| `max-depth` | 3 |
| `max-params` | 3 (sonst ein Objekt übergeben) |
| `no-nested-ternary` | verboten |
| Ungenutzter Code, Exporte, Abhängigkeiten | `knip` in CI, Fehler bricht den Build |

Wird eine Grenze erreicht, wird nach Aufgaben aufgeteilt, nie gekürzt, nur um die Grenze einzuhalten.

Überschreiten ist nur mit Begründung im Pull Request zulässig.

## Wartbarkeit (NFR-09)

- Code nach **Feature-Modulen** gliedern (Karte, Timeline, Buchansicht, Erzählstrang, Detail, Suche), nicht nach Dateityp. Ein Modul muss entfernbar sein, ohne andere zu brechen.
- Datei oder Komponente über **250 Zeilen** → aufteilen oder im Pull Request begründen.
- **Daten getrennt vom Code.** Inhalte liegen als JSON in `data/` und validieren gegen `schema/`. Inhaltsänderungen brauchen keine Code-Änderung.
- **Kartenbibliothek nur über eine eigene, schmale Schnittstelle** ansprechen, nie direkt aus Komponenten heraus.
- Fachlogik (Datierung, Ortsvererbung, Bibelstellen-Parser, Kartenstand-Auflösung) hat Unit-Tests. Kernabläufe haben E2E-Tests im mobilen Viewport.
- Neue Laufzeit-Abhängigkeit nur mit Begründung im Pull Request.
- Architekturentscheidungen als ADR in `docs/adr/`.

## Build und Deployment (NFR-06)

- Hosting: IONOS Deploy Now, statisch, kein Backend. **Produktion:** `main` → biblego.info (erst ab Release). **Staging:** Branch `dev` → automatisches IONOS-Staging-Deployment mit IONOS-Adresse (keine eigene Domain). Die `.htaccess` setzt dort automatisch `noindex`.
- Build-Kette (Node 22): `npm ci` → `npm run validate` → `npm run build` → Ausgabe ausschließlich in `./dist`.
- `npm run validate` prüft Schemata **und** alle Regeln aus `schema/README.md`, Abschnitt „Prüfungen". Ein Datenfehler bricht den Build ab.
- Die von IONOS erzeugten Workflow-Dateien (`*-orchestration.yaml`, `deploy-to-ionos.yaml`) nicht ändern; nur die Build-Datei anpassen.
  Ausnahme: deploy-to-ionos.yaml kürzt die Version auf 40 Zeichen (SHA-256-Repo, IONOS-Fehler, #45). Überschreibt IONOS die Datei, diese Änderung wiederherstellen.
- `public/.htaccess`: SPA-Fallback auf `index.html`, Sicherheits-Header, Caching, `noindex` außer für exakt `biblego.info`.
- Keine Zugangsdaten im Repo.

## Definition of Done für Pull Requests

Maßgeblich ist `docs/definition-of-done.md`.
