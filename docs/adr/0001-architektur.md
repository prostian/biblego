# ADR 0001 – Grundarchitektur: Framework, Karte, Ordnerstruktur

| | |
|---|---|
| **Status** | Vorgeschlagen – Entscheidung des Stakeholders offen (Punkt 1) |
| **Datum** | 2026-12-08 |
| **Betrifft** | FR-10 (#15), NFR-03 (#42), NFR-09 (#57), NFR-01, NFR-04, NFR-06, NFR-08, NFR-11 |

## Kontext

BibleGo ersetzt bibleland, das nicht mehr wartbar war. Die Ursache lag laut Analyse (NFR-09) nicht im Framework, sondern in Funktionsumfang, der schneller wuchs als die Struktur, und in einer Desktop-Grundlage.

Rahmenbedingungen aus den Anforderungen:

- **Rein statisch** auf IONOS Deploy Now (Apache, `.htaccess`), Build mit Node 22 über `npm ci` → `npm run validate` → `npm run build` → `./dist` (NFR-06)
- **Mobile first** als Abnahmeregel; Performance-Budget: JS initial < 150 kB gzip ohne Kartenbibliothek, Karte ≥ 30 fps auf Mittelklasse-Android (NFR-01, NFR-08)
- **Keine Anfragen an fremde Server zur Laufzeit**: Kacheln, Schriften, Relief selbst ausgeliefert (NFR-11)
- **Offline als PWA** im ersten Release (NFR-04)
- **Grenzen-Overlay** mit vielen Polygonen, Überblendung zwischen Kartenständen (FR-32 bis FR-34)
- Deutsche Pfade `/ereignis/…`, `/ort/…`, `/buch/…`, `/erzaehlung/…` (FR-15)
- Umsetzung erfolgt vollständig durch Claude Code

## Entscheidungen

### 1. Framework – **Stakeholder-Entscheidung offen**

| | **A: React + Vite + TypeScript** (Empfehlung) | **B: SvelteKit 3 + Svelte 5 + TypeScript** |
|---|---|---|
| Laufzeitgröße | ca. 45–60 kB gzip inkl. Router – innerhalb des Budgets | deutlich kleiner |
| Code-Menge je Komponente | mittel | geringer |
| Routing für SPA auf Apache | React Router, `.htaccess`-Fallback wie bibleland | eingebaut, `adapter-static` mit Fallback-Seite; Ausgabeordner muss auf `dist` gestellt werden |
| PWA | `vite-plugin-pwa` | `vite-plugin-pwa` / SvelteKit-Integration |
| Wiederverwendung aus bibleland | Fachlogik in TypeScript (Jahreszählung, Lesemodus) direkt übertragbar | Fachlogik übertragbar, UI nicht |
| **Risiko bei Umsetzung durch Claude Code** | gering: sehr stabile, verbreitete API | höher: Svelte 5 („Runes") und SvelteKit 3 (Konfiguration in den Vite-Plugin verschoben) sind jung; Verwechslung mit älterer Syntax ist ein bekanntes Problem |

**Empfehlung: A.** Das Wartbarkeitsproblem von bibleland wird durch Struktur, Regeln und Tests gelöst (Punkte 4–6), nicht durch das Framework. Bei vollständiger Umsetzung durch Claude Code wiegt die stabile, gut bekannte API schwerer als die kleinere Laufzeit von Svelte. Das Budget aus NFR-01 wird mit A eingehalten.

Gilt für beide Varianten: **kein globaler Zustandsspeicher** (bibleland nutzte einen zentralen Store). Die **URL ist die Quelle des Zustands** (gewähltes Ereignis, Buch, Erzählstrang, Overlay); was nicht in die URL gehört, bleibt lokal im jeweiligen Feature.

### 2. Karte – MapLibre GL JS

- **MapLibre GL JS, aktuelle Hauptversion 6.** Vektor-Rendering per GPU, Polygon-Overlays und GeoJSON-Clustering eingebaut, BSD-Lizenz.
- Version 6 **setzt WebGL2 voraus** und wird nur noch als ES-Modul ausgeliefert. Beides passt zum Build mit Vite; WebGL2 bestimmt den Browser-Support (Punkt 7).
- **Nur `src/map/` importiert MapLibre.** Alle Features sprechen die Karte über diese Schnittstelle an (NFR-09). Damit bleibt die Kartenbibliothek austauschbar, und Versionswechsel betreffen eine Stelle.

### 3. Basiskarte und Kartendaten – alles selbst gehostet

| Ebene | Quelle | Format | Ausgeliefert als |
|---|---|---|---|
| Wasser, Küsten, Landflächen, wenige moderne Orte | Protomaps-Basiskarte (OpenStreetMap-Daten, ODbL), Ausschnitt Spanien bis Persien | PMTiles (Vektor), Zoom bis ca. 10 | eine Datei unter `/karten/`, gelesen per HTTP-Range-Anfragen |
| Heutige Staatsgrenzen und deutsche Ländernamen | Eurostat GISCO Countries, 1:3 Mio. (FR-17) | GeoJSON | statische Datei |
| Relief (Atlas-Stil, NFR-10) | Natural Earth Schummerung (gemeinfrei) | Raster-PMTiles bis Zoom ca. 7 | statische Datei |
| Historische Grenzen | eigene Daten (`data/polities.json`) | GeoJSON aus den Daten | statische Datei |
| Schriften für Kartenbeschriftung | freie Serifenschrift (SIL OFL), nur lateinische Zeichen | Glyphen-PBF | `/schriften/` |

- **Eigener Kartenstil „Atlas"** (NFR-10): Beschriftung nur aus `name:de`, Fallback `name:latin`, nie lokaler Name (FR-17); keine Straßen, keine Verwaltungsgrenzen unterhalb der Staatsebene.
- PMTiles brauchen **HTTP-Range-Anfragen**. Apache unterstützt sie grundsätzlich; ob IONOS Deploy Now sie liefert und große Dateien annimmt, ist **ungeprüft** → Spike S-01 (#63).
- Kartendateien liegen **nicht im Git-Repo** (Größe). Sie werden per Skript erzeugt und im Build bereitgestellt; der Ablageort ist Teil von S-01.

### 4. Datenaufbereitung im Build

- `npm run validate`: JSON-Schema-Prüfung (Ajv, Draft 2020-12) **plus** alle Regeln aus `schema/README.md`, Abschnitt „Prüfungen". Läuft lokal, in CI und im Deploy-Build.
- `npm run build:data`: erzeugt aus `data/` die ausgelieferten Datenpakete:
  - **Abgeleitete Felder werden im Build berechnet**, nicht im Browser: geerbter Ort (FR-04), chronologische Reihenfolge (FR-21/FR-25), gültiger Kartenstand je Ereignis (FR-33), Nummerierung je Buch
  - Aufteilung: ein kleines Grundpaket (Bücher, Orte, Ereignis-Kurzdaten für die Startansicht) und je Buch ein Detailpaket (Zusammenfassungen, Schlüsselverse) – nachgeladen bei Bedarf (NFR-01)
  - Schlüsselvers-Texte werden aus dem Volltext gezogen; der Volltext wird nicht ausgeliefert (FR-41)
- Die Fachlogik dafür liegt in `src/domain/` und wird von Build-Skripten und App gemeinsam genutzt.

### 5. Ordnerstruktur nach Feature-Modulen (NFR-09)

```
src/
  app/          Routing, Grundlayout, Bottom-Sheet-Gerüst
  features/
    karte/      Karte, Marker, Cluster, Ortsliste (FR-11, FR-12, FR-14)
    overlay/    Kartenstände, Legende, Überblendung (FR-30–FR-34)
    timeline/   Timeline, Aufenthaltsbalken (FR-09, FR-21–FR-23)
    buch/       Buchfilter, Buchansicht (FR-20, FR-25)
    erzaehlung/ Folge-Modus, Routen (FR-07, FR-08)
    detail/     Ereignis-Detail, Schlüsselvers (FR-13, FR-42)
    seiten/     Impressum, Datenschutz, Quellen (NFR-07, NFR-11)
  map/          einzige Stelle mit MapLibre-Import
  domain/       reine Fachlogik ohne UI: datierung, ortsvererbung, bibelstelle, kartenstand, sortierung
  data/         Laden der Datenpakete
  ui/           gemeinsame Bausteine (BottomSheet, Schaltflächen, Symbole)
scripts/        validate, build-data, karten
data/  schema/  docs/
public/         .htaccess, Web-App-Manifest
```

Regeln, per ESLint erzwungen:

- `features/*` importiert aus `domain/`, `data/`, `map/`, `ui/` – **nie aus einem anderen Feature**. Verbindung nur über `app/` und die URL.
- `domain/` importiert nichts aus UI, Karte oder Browser-APIs (damit im Build nutzbar und einfach testbar).
- Nur `map/` importiert `maplibre-gl`.
- Datei über 250 Zeilen → Warnung.

### 6. Qualitätssicherung

| Ebene | Werkzeug | Standard |
|---|---|---|
| Fachlogik `domain/` | Vitest | Pflicht für Datierung, Ortsvererbung, Bibelstellen, Kartenstand, Sortierung |
| Abläufe | Playwright | **Standard-Viewport mobil** (360 × 640); Desktop als Zusatzlauf (NFR-08) |
| Barrierefreiheit | axe in Playwright | keine Verstöße „critical/serious" (NFR-02) |
| Datenschutz | Playwright | Test: nur Anfragen an die eigene Domain, keine Cookies (NFR-11) |
| Schrift | Playwright + Regex | kein nichtlateinisches Label in der Kartenansicht Naher Osten (FR-17) |
| Performance | Lighthouse CI, mobil | Werte aus NFR-01 |
| Stil | ESLint, Prettier, TypeScript `strict` | – |

### 7. Browser-Support (NFR-03)

Abgeleitet aus WebGL2 (MapLibre 6):

- iOS Safari und Chrome Android: aktuelle und vorherige Hauptversion
- Chrome, Edge, Firefox, Safari Desktop: aktuelle und vorherige Hauptversion
- Ohne WebGL2: verständlicher Hinweis statt weißer Seite. Die Listenansicht (FR-24) als Ausweichweg ist nicht im ersten Release.
- Festgehalten in `browserslist` in der Build-Konfiguration.

### 8. Offline (NFR-04)

- `vite-plugin-pwa` (Workbox): Manifest, Service Worker, Vorab-Speicherung von App und Grundpaket; Detailpakete und Schlüsselverse beim Ansehen.
- **Offene technische Frage:** Kartenkacheln aus PMTiles kommen über Range-Anfragen; deren Zwischenspeicherung im Service Worker ist nicht trivial → Spike S-02 (#64).

## Folgen

- Positiv: eine Stelle für die Karte, eine Stelle für Fachlogik, Features unabhängig entfernbar; Daten unabhängig vom Code prüfbar; keine Laufzeitabhängigkeit von Dritten.
- Negativ: Kartendaten (PMTiles, Relief, Glyphen) müssen selbst erzeugt und gepflegt werden; zusätzlicher Build-Schritt.
- Zwei Spikes vor der eigentlichen Umsetzung: **S-01 (#63)** (IONOS: Range-Anfragen, Dateigröße, Ablage der Kartendateien) und **S-02 (#64)** (Offline-Speicherung von PMTiles). Scheitert S-01, ist die Alternative: Kacheln als einzelne Dateien (`/{z}/{x}/{y}.pbf`) ausliefern – mehr Dateien, aber ohne Range-Anfragen.

## Offene Punkte

1. **Framework A oder B** – Stakeholder
2. Freie Serifenschrift für den Atlas-Stil – wird mit dem Gestaltungsleitfaden (NFR-10) gewählt
3. Kartenausschnitt (Bounding Box) und maximale Zoomstufe – im Spike S-01 anhand der Dateigröße festlegen
