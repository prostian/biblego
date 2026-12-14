# BibleGo

BibleGo zeigt auf einer Karte, **wo laut biblischer Erzählung welches Ereignis stattfand** – mit Timeline, Buchfilter, Erzählsträngen, einem Overlay der damaligen politischen Grenzen und dem Bibeltext. Die Seite ist für das Handy gebaut und ersetzt das Vorgängerprojekt bibleland auf [biblego.info](https://biblego.info).

> **Stand:** in Entwicklung. biblego.info zeigt bis zur Veröffentlichung weiter bibleland. Der aktuelle Entwicklungsstand (Branch `dev`) liegt auf der Staging-Adresse [home-5022104271.app-ionos.space](https://home-5022104271.app-ionos.space).

## Technologien im Überblick

| Bereich | Technologie | Wozu |
|---|---|---|
| Oberfläche | [Vue 3](https://vuejs.org) mit `<script setup>`, [TypeScript](https://www.typescriptlang.org) | Komponenten der Seite, typgeprüft |
| Adressen | [Vue Router 4](https://router.vuejs.org) | Deutsche Pfade wie `/ereignis/<id>`: Teilen, Neuladen, Zurück-Taste |
| Build | [Vite](https://vite.dev), Node 22 | Entwicklungsserver und Bündeln der Seite nach `dist/` |
| Karte | [MapLibre GL JS 6](https://maplibre.org) | Zeichnet die Karte im Browser mit WebGL2 |
| Kartendaten | [PMTiles](https://docs.protomaps.com/pmtiles/) | Die ganze Basiskarte in einer Datei, der Browser lädt nur die Teile, die er braucht |
| Basiskarte | [Protomaps](https://protomaps.com) aus [OpenStreetMap](https://www.openstreetmap.org/copyright) | Land und Wasser von Portugal bis Persien |
| Relief | [Natural Earth](https://www.naturalearthdata.com) | Schummerung im Stil eines Bibelatlas |
| Große Flüsse | [Natural Earth](https://www.naturalearthdata.com) | Nil, Jordan, Euphrat und Tigris bis Zoom 8 |
| Heutige Grenzen | [Eurostat GISCO](https://ec.europa.eu/eurostat/web/gisco) | Staatsgrenzen und deutsche Ländernamen |
| Schrift | [Literata](https://github.com/googlefonts/literata) (SIL OFL) | Serifenschrift für Karte, Überschriften und Bibeltext |
| Bibeltext | Elberfelder 1905, unrevidiert ([eBible.org](https://ebible.org/find/details.php?id=deuelo)) | Gemeinfreier Text für die Schlüsselverse |
| Ortsdaten | [OpenBible.info Geocoding](https://github.com/openbibleinfo/Bible-Geocoding-Data) | Abgleich der Koordinaten biblischer Orte |
| Hosting | [IONOS Deploy Now](https://www.ionos.de/hosting/deploy-now) | Statische Auslieferung, kein Server-Code |

## Wie die Teile zusammenspielen

**Statische Seite ohne Backend.** BibleGo besteht nur aus Dateien: HTML, JavaScript, Schriften, Kartendateien und JSON-Daten. Es gibt keinen Server, keine Datenbank, keine Anmeldung und keine Cookies. Alle Dateien kommen von der eigenen Adresse, die Seite fragt zur Laufzeit keine fremden Server an.

**Daten getrennt vom Code.** Ereignisse, Orte, Bücher, Erzählstränge und Quellen liegen als JSON in `data/`. Ihr Aufbau ist in `schema/` als [JSON Schema](https://json-schema.org) festgelegt. Wer Inhalte ändert, ändert keinen Code.

**Prüfen, bevor gebaut wird.** `npm run validate` prüft alle Daten gegen das Schema und gegen inhaltliche Regeln, z. B.: Jede Bibelstelle existiert im Text, Datierungen passen zur katholischen Chronologie, jede Quelle hat eine erlaubte Lizenz, Namen auf der Karte stehen nur in lateinischer Schrift. Ein Fehler bricht den Build ab.

**Abgeleitetes entsteht im Build.** Was sich aus den Daten berechnen lässt, berechnet der Build und nicht der Browser, z. B. die Reihenfolge der Ereignisse oder die Schlüsselverse aus dem Volltext. Der Volltext selbst wird nicht ausgeliefert.

**Kartendateien als Release.** Die Kartendateien sind zu groß für das Repository. Ein Skript (`scripts/karten.sh`) erzeugt sie reproduzierbar in GitHub Actions und legt sie als [GitHub-Release](https://github.com/prostian/biblego/releases) ab. Der Build lädt sie von dort und prüft ihre Prüfsummen.

**Karte hinter einer schmalen Schnittstelle.** Nur `src/map/` spricht MapLibre an. Der Rest der Seite kennt die Kartenbibliothek nicht, so bleibt sie austauschbar.

## Aufbau des Codes

```
src/app/        Einstieg und Grundlayout
src/features/   je Funktion ein Ordner (karte, timeline, …)
src/map/        einzige Stelle mit MapLibre
src/domain/     reine Fachlogik, z. B. Bibelstellen lesen
src/ui/         gemeinsame Bausteine: Bottom Sheet, Symbole, Texte, Gestaltung
data/           Inhalte als JSON
schema/         Datenmodell (JSON Schema)
scripts/        Prüfen, Datenaufbereitung, Kartendateien
tests/e2e/      Tests im Browser
docs/           Anforderungen, Architektur, Gestaltung
```

Zustand steht in der URL statt in einem globalen Speicher. Die Pfade sind deutsch: `/ereignis/<id>`, `/ort/<id>`, `/buch/<id>`, `/erzaehlung/<id>`.

## Qualität

| Werkzeug | Prüft |
|---|---|
| [Vitest](https://vitest.dev) | Fachlogik und Komponenten (Unit-Tests) |
| [Playwright](https://playwright.dev) | Abläufe im Browser, standardmäßig im Handy-Format 360 × 640 |
| [axe](https://github.com/dequelabs/axe-core) | Barrierefreiheit |
| [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci) | Ladegröße und Ladezeit mit gedrosselter CPU |
| [ESLint](https://eslint.org), [Prettier](https://prettier.io) | Code-Regeln und Formatierung, u. a. höchstens 250 Zeilen je Datei |
| [knip](https://knip.dev) | Ungenutzter Code und ungenutzte Abhängigkeiten |
| `vue-tsc` | Typen |

Alle Prüfungen laufen bei jedem Pull Request in GitHub Actions. Mobile first ist Abnahmeregel: jede Oberfläche zuerst für 360 × 640 px, bei 320 px voll bedienbar, Touch-Ziele mindestens 44 px.

## Entwickeln

Voraussetzung: Node 22.

```bash
npm ci             # Abhängigkeiten installieren
npm run dev        # Entwicklungsserver
npm run validate   # Daten prüfen
npm run build      # Seite nach dist/ bauen (lädt die Kartendateien)
npm test           # Unit-Tests
npm run test:e2e   # Browser-Tests
npm run lint       # Code-Regeln und Formatierung
```

Gearbeitet wird auf dem Branch `dev`: ein Issue, ein Branch, ein Pull Request gegen `dev`. `main` wird erst zur Veröffentlichung geändert. Regeln für die Mitarbeit stehen in [`CLAUDE.md`](CLAUDE.md), die Anforderungen in [`docs/ANFORDERUNGEN.md`](docs/ANFORDERUNGEN.md), die Architekturentscheidung in [`docs/adr/0001-architektur.md`](docs/adr/0001-architektur.md).

## Lizenzen

- **Code:** [MIT](LICENSE)
- **Eigene Inhalte in `data/`:** [CC BY-SA 4.0](DATA-LICENSE)
- **Übernommene Daten** behalten die Lizenz ihrer Quelle. Alle Quellen mit Lizenz und Namensnennung stehen in [`data/sources.json`](data/sources.json). Die Grenzdaten von Eurostat GISCO sind nur nicht-kommerziell nutzbar; BibleGo ist nicht-kommerziell.
