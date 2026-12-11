# ADR 0001 – Grundarchitektur: Framework, Karte, Ordnerstruktur

| | |
|---|---|
| **Status** | **Angenommen** (2026-12-08) – Framework: Vue 3. Ergänzt 2026-12-11: Kartendateien nach Spike S-01 (#63) |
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
| Wasser, Küsten, Landflächen, wenige moderne Orte | Protomaps-Basiskarte (OpenStreetMap-Daten, ODbL), Ausschnitt Spanien bis Persien | PMTiles (Vektor), **Zoom bis 9**, nur die Ebenen `earth` und `water` (S-01) | eine Datei unter `/karten/`, gelesen per HTTP-Range-Anfragen |
| Heutige Staatsgrenzen und deutsche Ländernamen | Eurostat GISCO Countries, 1:3 Mio. (FR-17) | GeoJSON | statische Datei |
| Relief (Atlas-Stil, NFR-10) | Natural Earth Schummerung (gemeinfrei) | Raster-PMTiles bis Zoom ca. 7 | statische Datei |
| Historische Grenzen | eigene Daten (`data/polities.json`) | GeoJSON aus den Daten | statische Datei |
| Schriften für Kartenbeschriftung | freie Serifenschrift (SIL OFL), nur lateinische Zeichen | Glyphen-PBF | `/schriften/` |

- **Eigener Kartenstil „Atlas"** (NFR-10): Beschriftung nur aus `name:de`, Fallback `name:latin`, nie lokaler Name (FR-17); keine Straßen, keine Verwaltungsgrenzen unterhalb der Staatsebene.
- PMTiles brauchen **HTTP-Range-Anfragen**. IONOS Deploy Now liefert sie korrekt aus; begrenzend ist das **Speicherkontingent von 50 MB je Deployment** → Ergebnis S-01 unten.
- Kartendateien liegen **nicht im Git-Repo** (Größe). Sie werden per Skript erzeugt, als Asset eines GitHub-Release abgelegt und im Deploy-Build nach `dist/karten/` geladen → Ergebnis S-01 unten.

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
- **Offene technische Frage:** Kartenkacheln aus PMTiles kommen über Range-Anfragen; deren Zwischenspeicherung im Service Worker ist nicht trivial → Spike S-02 (#64).

## Folgen

- Positiv: eine Stelle für die Karte, eine Stelle für Fachlogik, Features unabhängig entfernbar; Daten unabhängig vom Code prüfbar; keine Laufzeitabhängigkeit von Dritten.
- Negativ: Kartendaten (PMTiles, Relief, Glyphen) müssen selbst erzeugt und gepflegt werden; zusätzlicher Build-Schritt.
- Zwei Spikes vor der eigentlichen Umsetzung: **S-01 (#63)** (IONOS: Range-Anfragen, Dateigröße, Ablage der Kartendateien) und **S-02 (#64)** (Offline-Speicherung von PMTiles). S-01 ist abgeschlossen: PMTiles bleiben (Ergebnis unten). Einzelkacheln (`/{z}/{x}/{y}.pbf`) bleiben der Ausweichweg, falls S-02 die Offline-Speicherung von PMTiles nicht löst.

## Offene Punkte

1. Freie Serifenschrift für den Atlas-Stil – wird mit dem Gestaltungsleitfaden (NFR-10) gewählt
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

`mod_deflate` stört nicht, weil `.pmtiles` nicht in seiner Typenliste steht. Die `.htaccess` setzt für `.pmtiles` bisher weder `Content-Type` noch `Cache-Control`. Das ergänzt #48, mit einem Dateinamen, der den Stand enthält, und dann `immutable`.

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

Das Skript, das die Datei erzeugt, kommt mit #48 unter `scripts/`. Den Ablauf mit Release und Download prüft #48 im ersten echten Durchlauf.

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
- **Zoom bis 9**, nur `earth` und `water`, etwa 17 MB. MapLibre vergrößert die Kacheln über Zoom 9 hinaus. Zoom 10 passt mit 44,5 MB nicht neben App, Relief, Grenzen und Glyphen ins Kontingent.
- **Moderne Orte aus `places`** nimmt #48 nur in kleiner Auswahl auf, wenn der Stil sie braucht. Die vollständige Ebene kostet bis Zoom 9 weitere 10,5 MB.
- **Kontingent:** Alles in `dist/` zusammen muss unter 50 MB bleiben.
