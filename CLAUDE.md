# BibleGo – Regeln für die Entwicklung

BibleGo ist eine Website, die biblische Ereignisse auf einer Karte zeigt, wo sie laut Erzählung stattfanden – mit Timeline, Buchfilter, Erzählsträngen, historischem Grenzen-Overlay und Bibeltext. Sie ersetzt das Vorgängerprojekt bibleland (biblego.info), das nicht mehr wartbar war.

## Wo die Anforderungen stehen

- `docs/ANFORDERUNGEN.md` – Anforderungsdokument mit allen Entscheidungen. Maßgeblich.
- GitHub Issues in prostian/biblego – je Anforderung ein Issue (FR-xx, NFR-xx) mit Akzeptanzkriterien.
- `schema/` – verbindliches Datenmodell; `schema/README.md` erklärt Regeln und Pflichtprüfungen.
- `docs/mockups/` – Stakeholder-Mock-ups. Maßgeblich für Overlay-Darstellung und Ereignissymbole, **nicht** für die Basiskarte.

Arbeite nur an Dingen, für die es ein Issue gibt. Fehlt eines, frage nach, statt Funktionen zu erfinden.

## Nicht verhandelbar

1. **Mobile first** (NFR-08). Jede Oberfläche zuerst für 360 × 640 px entwerfen, bei 320 px voll bedienbar, einhändig bedienbar, Touch-Ziele ≥ 44 px, keine Funktion nur über Hover, Rechtsklick oder Tastatur. Tests laufen standardmäßig im mobilen Viewport. Desktop nutzt dieselben Komponenten.
2. **Nur freie Daten** (NFR-07). Jede Datenquelle steht in `data/sources.json` mit einer Lizenz aus der Allowlist. Keine Inhalte ohne geklärte Herkunft, nichts Kostenpflichtiges.
3. **Kartenbeschriftung deutsch und nur lateinische Schrift** (FR-17). Namensfeld-Fallback `name:de` → `name:latin` → `name:en`, **nie** der lokale Name. Keine Verwaltungsgrenzen unterhalb der Staatsebene.
4. **Zeitangaben sind Spannen**, katholische Chronologie (FR-03). Keine Scheingenauigkeit: Unsicheres wird als unsicher angezeigt.
5. **Bibeltext:** Elberfelder 1905 für 66 Bücher, Allioli/Arndt 1914 für die deuterokanonischen Bücher und die Zusätze zu Ester/Daniel (FR-40, FR-44). 73 Bücher.
6. **URL-Pfade auf Deutsch**: `/ereignis/<id>`, `/ort/<id>`, `/buch/<id>`, `/erzaehlung/<id>`. Alte bibleland-Pfade dürfen nie 404 liefern (FR-15).

## Wartbarkeit (NFR-09)

- Code nach **Feature-Modulen** gliedern (Karte, Timeline, Buchansicht, Erzählstrang, Detail, Suche), nicht nach Dateityp. Ein Modul muss entfernbar sein, ohne andere zu brechen.
- Datei oder Komponente über **250 Zeilen** → aufteilen oder im Pull Request begründen.
- **Daten getrennt vom Code.** Inhalte liegen als JSON in `data/` und validieren gegen `schema/`. Inhaltsänderungen brauchen keine Code-Änderung.
- **Kartenbibliothek nur über eine eigene, schmale Schnittstelle** ansprechen, nie direkt aus Komponenten heraus.
- Fachlogik (Datierung, Ortsvererbung, Bibelstellen-Parser, Kartenstand-Auflösung) hat Unit-Tests. Kernabläufe haben E2E-Tests im mobilen Viewport.
- Neue Laufzeit-Abhängigkeit nur mit Begründung im Pull Request.
- Architekturentscheidungen als ADR in `docs/adr/`.

## Build und Deployment (NFR-06)

- Hosting: IONOS Deploy Now, statisch, kein Backend. Produktion `main` → biblego.info, Staging → dev.biblego.info.
- Build-Kette (Node 22): `npm ci` → `npm run validate` → `npm run build` → Ausgabe ausschließlich in `./dist`.
- `npm run validate` prüft Schemata **und** alle Regeln aus `schema/README.md`, Abschnitt „Prüfungen". Ein Datenfehler bricht den Build ab.
- Die von IONOS erzeugten Workflow-Dateien (`*-orchestration.yaml`, `deploy-to-ionos.yaml`) nicht ändern; nur die Build-Datei anpassen.
- `public/.htaccess`: SPA-Fallback auf `index.html`, Sicherheits-Header, Caching, `noindex` außer für exakt `biblego.info`.
- Keine Zugangsdaten im Repo.

## Definition of Done für Pull Requests

- [ ] Issue verlinkt, Akzeptanzkriterien erfüllt
- [ ] Mobile-Checkliste aus NFR-08 erfüllt, Screenshot im mobilen Viewport angehängt
- [ ] `npm run validate`, Lint, Typen, Unit- und E2E-Tests grün
- [ ] Keine neue Datenquelle ohne Eintrag in `data/sources.json`
