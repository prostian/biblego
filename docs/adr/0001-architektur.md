# ADR 0001 – Grundarchitektur: Framework, Karte, Ordnerstruktur

| | |
|---|---|
| **Status** | **Angenommen** (2026-12-08) – Framework: Vue 3. Ergänzt 2026-12-11: Kartendateien nach Spike S-01 (#63), Offline-Speicherung der Karte nach Spike S-02 (#64), Kartenstack nach #15. Ergänzt 2026-12-14: Kartenbeschriftung nur aus `name:de` oder eigenen Daten (#121) |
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

### 1. Framework – **Vue 3 + Vite + TypeScript** (Stakeholder-Entscheidung)

Verglichen wurden:

| | React + Vite | **Vue 3 + Vite** (gewählt) | SvelteKit 3 + Svelte 5 |
|---|---|---|---|
| Laufzeitgröße inkl. Router (gzip) | ca. 45–60 kB | ca. 40–45 kB | am kleinsten |
| Code-Menge je Komponente | am meisten | geringer (Single-File-Components) | am geringsten |
| Stabilität der API | sehr stabil | stabil (Vue 3, Composition API seit 2020) | jung; Svelte 5 und SvelteKit 3 brachten große Umbrüche |
| Risiko bei Umsetzung durch Claude Code | am geringsten | gering | höher (Vermischung alter und neuer Syntax) |
| Vite, PWA, Tests | gut | sehr gut (Vite und Vitest stammen aus dem Vue-Umfeld) | gut |

**Begründung:** weniger Code je Komponente als React bei stabiler, verbreiteter API; Budget aus NFR-01 wird eingehalten. Die Fachlogik liegt framework-unabhängig in `src/domain/` und ist damit in jedem Fall übertragbar. SvelteKit wurde wegen der jungen Umbrüche verworfen.

**Festlegungen für Vue:**
- **Nur Composition API mit `<script setup lang="ts">`.** Die ältere Options API ist nicht zulässig; ESLint (`eslint-plugin-vue`, Regel `vue/component-api-style`) erzwingt das.
- **Routing:** Vue Router im History-Modus mit deutschen Pfaden (FR-15); `.htaccess`-Fallback auf `index.html` wie bisher.
- **Kein globaler Store** (kein Pinia, kein Vuex). Die **URL ist die Quelle des Zustands** (gewähltes Ereignis, Buch, Erzählstrang, Overlay). Wiederverwendbare Logik je Feature als Composables (`useBuchansicht()` usw.).
- **Typprüfung:** `vue-tsc` im Build und in CI.

### 2. Karte – MapLibre GL JS

- **MapLibre GL JS, aktuelle Hauptversion 6.** Vektor-Rendering per GPU, Polygon-Overlays und GeoJSON-Clustering eingebaut, BSD-Lizenz.
- Version 6 **setzt WebGL2 voraus** und wird nur noch als ES-Modul ausgeliefert. Beides passt zum Build mit Vite; WebGL2 bestimmt den Browser-Support (Punkt 7).
- **Nur `src/map/` importiert MapLibre.** Alle Features sprechen die Karte über diese Schnittstelle an (NFR-09). Damit bleibt die Kartenbibliothek austauschbar, und Versionswechsel betreffen eine Stelle.

### 3. Basiskarte und Kartendaten – alles selbst gehostet

| Ebene | Quelle | Format | Ausgeliefert als |
|---|---|---|---|
| Wasser, Küsten, Landflächen, wenige moderne Orte | Protomaps-Basiskarte (OpenStreetMap-Daten, ODbL), Ausschnitt Spanien bis Persien | PMTiles (Vektor), **Zoom bis 9**, nur die Ebenen `earth` und `water` (S-01) | `/karten/basiskarte-<stand>.pmtiles`, gelesen per HTTP-Range-Anfragen |
| Heutige Staatsgrenzen und deutsche Ländernamen | Eurostat GISCO Countries 2024, 1:3 Mio. (FR-17) | GeoJSON: Grenzen ohne Küsten; Beschriftungspunkte nur mit deutschem Namen | `/karten/grenzen-<stand>.geojson`, `/karten/laender-<stand>.geojson` |
| Relief (Atlas-Stil, NFR-10) | Natural Earth Shaded Relief Basic (gemeinfrei) | Raster-PMTiles, WebP in Graustufen, Zoom 2 bis 7 | `/karten/relief-<stand>.pmtiles` |
| Historische Grenzen | eigene Daten (`data/polities.json`) | GeoJSON aus den Daten | statische Datei |
| Schriften für Kartenbeschriftung | Literata (SIL OFL), lateinischer Teilsatz (#60) | WOFF2. MapLibre 6 zeichnet die Glyphen selbst daraus (`font-faces` im Stil), Glyphen-PBF sind nicht nötig (#15) | `/schriften/` |

- **Eigener Kartenstil „Atlas"** (NFR-10): Beschriftung nur aus `name:de` oder eigenen Daten, kein Ausweichen auf `name:latin`, `name:en` oder den lokalen Namen; fehlt der deutsche Name, entfällt die Beschriftung (FR-17, #121); keine Straßen, keine Verwaltungsgrenzen unterhalb der Staatsebene.
- PMTiles brauchen **HTTP-Range-Anfragen**. IONOS Deploy Now liefert sie korrekt aus; begrenzend ist das **Speicherkontingent von 50 MB je Deployment** → Ergebnis S-01 unten.
- Kartendateien liegen **nicht im Git-Repo** (Größe). Sie werden per Skript erzeugt, als Asset eines GitHub-Release abgelegt und im Deploy-Build nach `dist/karten/` geladen → Ergebnis S-01 und Umsetzung #15 unten.

### 4. Datenaufbereitung im Build

- `npm run validate`: JSON-Schema-Prüfung (Ajv, Draft 2020-12) **plus** alle Regeln aus `schema/README.md`, Abschnitt „Prüfungen". Läuft lokal, in CI und im Deploy-Build.
- `npm run build:data`: erzeugt aus `data/` die ausgelieferten Datenpakete:
  - **Abgeleitete Felder werden im Build berechnet**, nicht im Browser: geerbter Ort (FR-04), chronologische Reihenfolge (FR-21/FR-25), gültiger Kartenstand je Ereignis (FR-33), Nummerierung je Buch, Zeitspanne je Buch (FR-25)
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
| Komponenten | Vitest + Vue Test Utils | für Komponenten mit eigener Logik |
| Fachlogik `domain/` | Vitest | Pflicht für Datierung, Ortsvererbung, Bibelstellen, Kartenstand, Sortierung |
| Abläufe | Playwright | **Standard-Viewport mobil** (360 × 640); Desktop als Zusatzlauf (NFR-08) |
| Barrierefreiheit | axe in Playwright | keine Verstöße „critical/serious" (NFR-02) |
| Datenschutz | Playwright | Test: nur Anfragen an die eigene Domain, keine Cookies (NFR-11) |
| Schrift | Playwright + Regex | kein nichtlateinisches Label in der Kartenansicht Naher Osten (FR-17) |
| Performance | Lighthouse CI, mobil | Werte aus NFR-01 |
| Stil | ESLint mit `eslint-plugin-vue`, Prettier, TypeScript `strict`, `vue-tsc` | nur `<script setup>` |
| Code-Umfang | ESLint (`max-lines` 250, `max-lines-per-function` 40, `complexity` 10, `max-depth` 3, `max-params` 3, `no-nested-ternary`), `knip` | ungenutzter Code und ungenutzte Abhängigkeiten brechen den Build |

### 7. Browser-Support (NFR-03)

Abgeleitet aus WebGL2 (MapLibre 6):

- iOS Safari und Chrome Android: aktuelle und vorherige Hauptversion
- Chrome, Edge, Firefox, Safari Desktop: aktuelle und vorherige Hauptversion
- Ohne WebGL2: verständlicher Hinweis statt weißer Seite. Die Listenansicht (FR-24) als Ausweichweg ist nicht im ersten Release.
- Festgehalten in `browserslist` in der Build-Konfiguration.

### 8. Offline (NFR-04)

- `vite-plugin-pwa` (Workbox): Manifest, Service Worker, Vorab-Speicherung von App und Grundpaket; Detailpakete und Schlüsselverse beim Ansehen.
- **Gesehene Kartenausschnitte:** Der Service Worker speichert jede Range-Antwort der Kartendatei und liefert sie offline wieder aus → Ergebnis S-02 unten.

## Folgen

- Positiv: eine Stelle für die Karte, eine Stelle für Fachlogik, Features unabhängig entfernbar; Daten unabhängig vom Code prüfbar; keine Laufzeitabhängigkeit von Dritten.
- Negativ: Kartendaten (Basiskarte, Relief, heutige Grenzen) müssen selbst erzeugt und gepflegt werden; zusätzlicher Build-Schritt.
- Zwei Spikes vor der eigentlichen Umsetzung: **S-01 (#63)** (IONOS: Range-Anfragen, Dateigröße, Ablage der Kartendateien) und **S-02 (#64)** (Offline-Speicherung von PMTiles). Beide sind abgeschlossen: PMTiles bleiben (S-01), und der Service Worker kann gesehene Ausschnitte daraus offline speichern (S-02). Der Ausweichweg über Einzelkacheln (`/{z}/{x}/{y}.pbf`) wird nicht gebraucht.

## Offene Punkte

1. ~~Freie Serifenschrift für den Atlas-Stil~~ – entschieden in #60: Literata
2. ~~Kartenausschnitt und maximale Zoomstufe~~ – entschieden in S-01 (#63): `-10,12,64,48`, Zoom bis 9

## Ergebnis Spike S-01 (#63), 2026-12-11

Getestet auf der IONOS-Adresse des Spike-Branches `63-spike-pmtiles` mit zufälligen, nicht komprimierbaren Testdateien. Die Größen sind gemessen an der Protomaps-Tagesversion `20261210`. Prototyp und Messskripte liegen nur auf diesem Branch.

### 1. HTTP-Range-Anfragen: funktionieren

| Anfrage | Antwort |
|---|---|
| `curl -I` auf `/karten/probe-45mb.pmtiles` | `200`, `Accept-Ranges: bytes`, `Content-Length: 45000000`, `ETag` |
| `Range: bytes=22500000-22565535` mit `Accept-Encoding: gzip, br` | `206 Partial Content`, `Content-Range: bytes 22500000-22565535/45000000`, **kein** `Content-Encoding` |
| Prüfsummen von drei 64-KiB-Bereichen (Anfang, Mitte, Ende) | gleich wie im Build |
| Zwei Bereiche in einer Anfrage | `206`, `multipart/byteranges` |
| Bereich hinter dem Dateiende | `416` |

`mod_deflate` stört nicht, weil `.pmtiles` nicht in seiner Typenliste steht. Die `.htaccess` setzte für `.pmtiles` weder `Content-Type` noch `Cache-Control`. Das ergänzt #15: Der Dateiname enthält den Stand, deshalb `immutable`.

### 2. Dateigröße: 50 MB für das ganze Deployment

Deploy Now prüft die **Summe von `dist/`**, nicht die einzelne Datei:

- 45,2 MB: angenommen
- 51,2 MB: abgelehnt mit `The deployment is larger (51202310) than the allowed quota (50003968)`
- 850 MB: abgelehnt mit derselben Meldung

Das Kontingent beträgt **50 003 968 Byte**. Es entspricht dem Grundtarif von Deploy Now; laut IONOS hat der Tarif „Static project“ 1 GB je Deployment. Jedes Branch-Deployment hat ein eigenes Kontingent.

### 3. Ablage der Kartendateien: GitHub-Release

| Weg | Bewertung |
|---|---|
| **Asset eines GitHub-Release** (gewählt) | Feste, versionierte Datei, zum Beispiel Release `karten-20261210`. Der Deploy-Build lädt sie über eine feste Adresse und prüft die SHA-256-Summe. Kein Kontingent für Downloads bei öffentlichen Repos. Bis 2 GiB je Datei |
| Im Deploy-Build erzeugen | Jeder Deploy lädt etwa 250 MB von build.protomaps.com. Die Tagesversionen verschwinden nach einiger Zeit, deshalb wäre der Build nicht wiederholbar, und jeder Deploy änderte die Karte |
| Git LFS | Freies Kontingent 1 GB Speicher und 1 GB Download im Monat; jeder Deploy lädt die Datei, deshalb wäre das Kontingent schnell aufgebraucht |

Das Skript, das die Datei erzeugt, kommt mit #15 unter `scripts/`. Den Ablauf mit Release und Download prüft #15 im ersten echten Durchlauf.

### 4. Größe des Ausschnitts und Zoomstufe

Ausschnitt `-10,12,64,48` (West, Süd, Ost, Nord): Portugal bis Ostiran, Jemen bis zu den Alpen. Er umfasst alle Orte in `data/places.json` (derzeit Länge 12,5 bis 48,5, Breite 28,5 bis 41,9).

| Bis Zoom | Alle Ebenen | `earth` + `water` | `earth` + `water` + `places` |
|---|---|---|---|
| 8 | 85,8 MB | 4,0 MB | 10,5 MB |
| 9 | 244,0 MB | **17,1 MB** | 27,6 MB |
| 10 | 584,0 MB | 44,5 MB | 81,7 MB |

Etwa 70–80 % der vollständigen Kacheln entfallen auf `landuse`, das der Atlas-Stil nicht zeigt. `water` enthält Meere, Seen und Flüsse.

**Entscheidung:**

- **PMTiles**, weil Range-Anfragen funktionieren.
- **Zoom bis 9**, nur `earth` und `water`, etwa 17 MB. MapLibre vergrößert die Kacheln über Zoom 9 hinaus. Zoom 10 passt mit 44,5 MB nicht neben App, Relief, Grenzen und Schriften ins Kontingent.
- **Moderne Orte aus `places`** nimmt #48 nur in kleiner Auswahl auf, wenn der Stil sie braucht. Die vollständige Ebene kostet bis Zoom 9 weitere 10,5 MB. Ergebnis in #48: nicht nötig, die abgenommene Musterkarte (#60) zeigt keine heutigen Orte.
- **Kontingent:** Alles in `dist/` zusammen muss unter 50 MB bleiben.

## Ergebnis Spike S-02 (#64), 2026-12-11

Der Prototyp liegt nur auf dem Branch `64-spike-offline`: `spike/64/` und `public/spike-64-sw.js`. Er zeigt eine Karte aus einer PMTiles-Datei mit dem Ausschnitt `29,27,40,38` (Mittelägypten bis Südtürkei), Zoom bis 9, alle Ebenen, 11 MB. Die Datei hat das Programm `pmtiles` aus der Protomaps-Tagesversion `20261210` geschnitten. Geprüft wurde mit Playwright in Chromium bei 360 × 640 gegen `vite preview`.

### Verglichene Wege

| Weg | Bewertung |
|---|---|
| **Service Worker speichert die Range-Antworten** (gewählt) | Funktioniert im Prototyp. Liegt ganz im Service Worker, den NFR-04 ohnehin braucht. `src/map/` und pmtiles bleiben unverändert |
| Protokoll-Handler speichert entpackte Kacheln (IndexedDB) | Nicht gebaut. Bräuchte Code in `src/map/` und eine zweite Ablage für Kopf und Verzeichnisse der Datei. Für die App-Dateien wäre der Service Worker trotzdem nötig |
| Niedrige Zoomstufen vorab vollständig laden | Für NFR-04 nicht nötig, weil die Startansicht nach dem ersten Besuch gespeichert ist. Mit dem gewählten Weg wäre es später ohne neuen Mechanismus möglich: Die App ruft die Kacheln einmal ab. `earth` und `water` im ganzen Ausschnitt: bis Zoom 6 etwa 0,6 MB, bis Zoom 7 etwa 1,6 MB |

### So funktioniert es

- Der Service Worker beantwortet jede Anfrage mit `Range`-Kopf an die Kartendatei: zuerst aus dem Cache, sonst aus dem Netz, und dann speichert er die Antwort.
- Die Cache API nimmt keine `206`-Antworten an. Jede Spanne liegt deshalb als `200` unter der Adresse der Datei mit der Spanne als Parameter, zum Beispiel `…/karte.pmtiles?bereich=bytes=0-16383`. Beim Ausliefern wird sie wieder zu `206`. pmtiles fragt für dieselbe Kachel immer dieselbe Spanne an.
- **Ohne ETag.** IONOS bildet den ETag aus Größe und Änderungszeit, und jedes Deployment setzt die Änderungszeit neu. Belegt ist das an einer unveränderten Schrift auf dem Staging-Deployment: `ETag: "4fc4-6625e86116a00"`, `Last-Modified` ist die Zeit des letzten Deployments.
  - Nach einem Deployment hätten gespeicherte und neue Spannen verschiedene ETags. pmtiles bricht dann mit `EtagMismatch` ab, und ungesehene Kacheln fehlen.
  - Der Service Worker entfernt deshalb den ETag. Das ist sicher, weil sich der Inhalt unter einem Dateinamen nie ändert: Ein neuer Stand bekommt einen neuen Namen (S-01).
- **Erster Besuch.** Anfragen, bevor der Service Worker die Seite steuert, laufen an ihm vorbei. Fehlt der Kopf der Datei im Cache, bleibt die Karte offline leer.
  - Die Karte startet deshalb erst, wenn der Service Worker die Seite steuert. Im Test war das 110–170 ms nach Seitenstart der Fall.
  - Gibt es keinen Service Worker, weil der Browser ihn nicht unterstützt oder die Registrierung scheitert, darf die Karte nicht warten. Das hat der Prototyp nicht umgesetzt.

### Speicherbedarf

Die Testsitzung: Übersicht, Jerusalem bis Zoom 9, Jericho, See Genezareth, Damaskus, Nildelta.

| | Spannen | Gespeichert |
|---|---|---|
| Prototyp-Datei, alle Ebenen | 18 | 1,38 MB |
| Dieselben Spannen, nur `earth` + `water`, umgerechnet mit `spike/64/gefiltert.mjs` | 18 | 0,07 MB |

**Begrenzung:**

- Jede Spanne wird einmal gespeichert. Der Cache enthält deshalb höchstens die ganze Kartendatei, mit Zoom 9 und `earth` + `water` etwa 17 MB (S-01).
- Jede Kartendatei hat einen eigenen Cache. Lädt die Karte eine Datei mit neuem Namen, löscht der Service Worker die Caches der älteren Dateien.
- Eine weitere Grenze für Anzahl oder Alter der Einträge ist nicht nötig.

### Geprüft

Mit Playwright in Chromium, Viewport 360 × 640:

| Test | Ergebnis |
|---|---|
| Sitzung ansehen, Netz aus, neu laden | Alle gesehenen Ansichten erscheinen ohne Kachelfehler |
| Ungesehener Ausschnitt ohne Netz (Zypern, Zoom 9) | Kachelfehler. MapLibre zeigt dort nur die gröbere Kachel aus der Übersicht, solange sie im Speicher liegt. Das belegt zugleich, dass das Netz wirklich aus ist |
| Neuer ETag wie nach einem Deployment | Mit ETag 2 Kachelfehler (`EtagMismatch`), ohne ETag keiner |
| Neuer Dateiname der Kartendatei | Nur noch der Cache der neuen Datei ist vorhanden |

**Offen:** Der Flugmodus-Test auf Galaxy S25 und iPhone 15+ steht noch aus. Er braucht eine IONOS-Adresse für den Spike-Branch, sonst kommt er mit #43.

### Für die Umsetzung

- **#43:** Die Logik des Prototyps (rund 30 Zeilen) kommt als eigene Route in den Service Worker von `vite-plugin-pwa`. App und Grundpaket speichert Workbox vorab.
- **#43, Safari:** Safari kann den Speicher einer Website löschen, wenn sie länger nicht besucht wurde. Für Web-Apps auf dem Home-Bildschirm gilt das nicht in gleicher Weise. #43 prüft das auf dem iPhone.
- **#15:** MapLibre 6 lädt seinen Worker als eigene Datei. Mit Vite braucht es `import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url"` und `setWorkerUrl(workerUrl)`, sonst bleibt die Karte leer („Worker failed to load“).

## Umsetzung #15 (Kartenstack), 2026-12-11

### Kartendateien erzeugen und ausliefern

- `scripts/karten.sh <stand> <ziel>` erzeugt alle Kartendateien. `pmtiles` (protomaps/go-pmtiles) schneidet den Ausschnitt aus der Protomaps-Basiskarte, `tile-join` (felt/tippecanoe) behält nur `earth` und `water`, GDAL erzeugt Relief und Grenzen. Die Downloads von Natural Earth und GISCO sind mit SHA-256 festgeschrieben.
- Der Workflow `.github/workflows/karten.yml` führt das Skript unter Linux aus:
  - in jedem Pull Request, der Skript oder Workflow ändert, als Probe mit der neuesten Protomaps-Tagesversion; das Ergebnis liegt als Artefakt bei;
  - beim Tag `karten-<stand>` mit einem GitHub-Release, das die Lizenzhinweise enthält (ODbL für die Basiskarte).
- Der Stand ist die Protomaps-Tagesversion, zum Beispiel `20261211`. Er steht in jedem Dateinamen, deshalb cacht die `.htaccess` die Dateien als `immutable`.
- **Bytegleich wiederholbar:** Zwei Läufe mit demselben Stand ergaben dieselben SHA-256-Summen. Verschwindet die Tagesversion bei Protomaps, bleibt das Release die Quelle.
- `npm run build` lädt die Dateien mit `scripts/karten-laden.ts` aus dem Release nach `public/karten/` und prüft sie gegen die Summen in `src/map/kartendateien.json`. Zum Schluss bricht `scripts/dist-groesse.ts` ab, wenn `dist/` 50 MB erreicht.

| Datei | Größe |
|---|---|
| `basiskarte-20261211.pmtiles` | 17,1 MB |
| `relief-20261211.pmtiles` | 1,6 MB |
| `grenzen-20261211.geojson` | 0,26 MB |
| `laender-20261211.geojson` | 0,01 MB |
| **`dist/` gesamt** | **20,8 MB** von 50 MB |

Zum Relief:

- GDAL schreibt die niedrigeren Zoomstufen nur mit `gdaladdo -oo TILE_FORMAT=WEBP` als WebP, sonst als PNG. Mit PNG waren es 10,9 MB.
- Graustufen statt eines Deckkraftkanals, weil WebP die Deckkraft verlustfrei speichert. Bei 14 % Deckkraft weicht die normale Überblendung um höchstens etwa 6 von 255 Stufen von der multiplikativen Schummerung aus `docs/design.md` ab.

### Karte im Browser

- `src/map/karte.ts` legt die Karte an. `src/map/stil.ts` enthält den Stil: Farben aus den CSS-Variablen von `docs/design.md`, Namensnennung aus `data/sources.json`.
- Kann der Browser keine WebGL2-Fläche anlegen, wirft MapLibre `GPUInitializationError`, und die App zeigt den WebGL-Hinweis (#82).
- MapLibre 6 startet seinen Worker als Modul (`.mjs`). Die `.htaccess` liefert `.mjs` deshalb als `text/javascript` aus, sonst verweigert der Browser den Worker.
- **Schrift ohne Glyphen-Dateien** (vom Stakeholder bestätigt, 2026-12-11): MapLibre 6 kennt `font-faces` im Stil und zeichnet die Glyphen im Browser aus der WOFF2-Datei. Geprüft mit Literata 600 auf der Testseite des Leistungstests: Die Beschriftung erscheint in Literata, geladen wird nur `/schriften/literata-latin-600-normal.woff2`.

### Leistung

`tests/e2e/karte-leistung.spec.ts`: der Kartenstil mit 2.000 Markern und 30 beschrifteten Flächen, 8 s Schwenken und Zoomen, CPU 4-fach gedrosselt wie bei Lighthouse (#40).

| Ansicht | fps |
|---|---|
| mobil, 360 × 640 | 79–80 |
| Desktop, 1280 × 720 | 50–53 |

- Gemessen in vollem Chromium mit Grafikprozessor. Die Drosselung betrifft nur die CPU; die Grafikkarte des Messrechners ist schneller als die eines Handys. Die Grafikseite prüft der Gerätetest bei der Abnahme von M1.
- Ohne Grafikprozessor rechnet Chromium WebGL mit SwiftShader in Software: mobil 11 fps, auch ohne Drosselung nur 16 fps. Das misst den Rechner, nicht die Karte. Der Test wird dann übersprungen. Die Runner von GitHub Actions haben keinen Grafikprozessor.
