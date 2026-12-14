# BibleGo – Anforderungsdokument

| | |
|---|---|
| **Version** | **1.13 – Basis für die Umsetzung** |
| **Datum** | 2026-12-14 |
| **Repository** | https://github.com/prostian/biblego |
| **Stakeholder / Product Owner** | Markus |
| **Status** | Fachlich vollständig. Änderungen ab hier nur über neue Issues; dieses Dokument wird dann nachgezogen. |

**Maßgeblichkeit:** Dieses Dokument beschreibt *was* und *warum*. Die Details stehen in den GitHub-Issues (je Anforderung ein Issue mit Akzeptanzkriterien), das Datenmodell in `schema/`, die Technik in `docs/adr/`. Bei Widersprüchen gilt: Schema > Issue > dieses Dokument – und der Widerspruch wird als Fehler gemeldet.

---

## 1. Ziel

Eine Website, die auf einer Karte zeigt, **wo laut biblischer Erzählung welches Ereignis stattgefunden hat** – mit Timeline, Buchfilter, Erzählsträngen, Aufenthalten, Bibelstellen und einem Overlay der damaligen politischen Grenzen.

BibleGo **ersetzt bibleland** (biblego.info). Die Idee bleibt; bibleland war nicht mehr wartbar, und Mobile first war dort nicht nachrüstbar. Die **Daten** von bibleland sind Startbestand (FR-54), der **Code** wird nicht übernommen.

### Leitprinzipien

1. **Mobile first** – Hauptnutzung am Handy; Abnahmeregel für jedes Feature (NFR-08)
2. **„Laut Erzählung"** – wiedergeben, was der Text sagt; Unsicheres als unsicher zeigen; Streitfragen darstellen, nicht entscheiden
3. **Freie Daten** – alles kostenlos und rechtmäßig nutzbar (NFR-07)
4. **Deutsch und lesbar** – alle Kartenbeschriftungen deutsch, nur lateinische Schrift (FR-17)
5. **Leichtgewichtig** – flüssig ab Galaxy S10, iPhone 11 und auf älteren Laptops (NFR-01)
6. **So wenig Code wie möglich** – Clean Code, Struktur vor Umfang (NFR-09, `CLAUDE.md`)

---

## 2. Zielgruppe und Nutzung

**Zielgruppe:** Christen, die die Bibel gelesen haben und die Ereignisse geografisch sehen möchten. Hauptgerät ist das Handy.

**Hauptnutzungen**
1. **Eine Erzählung verfolgen** – z. B. Abrahams Reise, Josefsgeschichte, Missionsreisen des Paulus, Feldzüge (FR-08, FR-07)
2. **Nachschlagen**, wo etwas geschah und wie die Grenzen damals aussahen – wichtigster Fall: die **Königebücher** mit vielen Kriegen und Grenzänderungen

**Kernabläufe**
- **Start:** Karte mit allen Ereignissen; Overlay „Zeit Jesu (um 30 n. Chr.)", deutlich beschriftet (FR-11)
- **Ort antippen:** ein Ereignis → Detail; mehrere → chronologische Auswahlliste im Bottom Sheet (FR-12)
- **Ereignis-Detail:** Schlüsselvers als Text, darunter „Die ganze Erzählung: Buch X–Y" (FR-13, FR-42)
- **Buch wählen:** Zeitspanne des Buchs, Ereignisse chronologisch nummeriert, Vor/Zurück (FR-25)
- **Erzählstrang folgen:** Schritt für Schritt mit Route; Karte und Grenzen wechseln mit (FR-08, FR-33)
- **Aufenthalte:** z. B. Josef und Israel in Ägypten ab Gen 39 bis Buchende, in Timeline und Karte sichtbar (FR-09)

**Referenz-Mock-up:** `docs/mockups/mockup-overlay-v1.png` – maßgeblich für Overlay-Darstellung und Ereignissymbole, **nicht** für die Basiskarte (dort falsche, nichtlateinische Beschriftung).

---

## 3. System im Überblick

```
Handy (Hochformat)
┌──────────────────────────────┐
│ Karte (MapLibre, Atlas-Stil) │  heutige Grenzen (GISCO) + historisches Overlay
│   Marker · Cluster · Routen  │
├──────────────────────────────┤
│ Timeline (chronologisch)     │
├──────────────────────────────┤
│ Bottom Sheet                 │  Liste · Detail · Buchansicht · Erzählstrang
└──────────────────────────────┘
statisch ausgeliefert von biblego.info (IONOS Deploy Now), keine fremden Server
```

Technik: **Vue 3 + Vite + TypeScript**, **MapLibre GL JS 6**, selbst gehostete Kartendaten, Datenaufbereitung im Build – siehe **ADR 0001** (`docs/adr/0001-architektur.md`).

---

## 4. Funktionale Anforderungen

Meilensteine: **M0** Gerüst · **M1** Karte und Daten · **M2** Navigation · **M3** Overlay · **M4** Release · **Später** = nicht im ersten Release.

### 4.1 Datenmodell (Epic #1)

| ID | Issue | Anforderung | Meilenstein |
|---|---|---|---|
| FR-01 | #8 | Nur **Schlüsselereignisse**; Auswahl durch Claude Code nach Erfassungsregel; Parallelberichte = ein Ereignis; Briefe: Abfassungsort, Empfänger, erwähnte Reisen | M1 |
| FR-02 | #9 | Orte mit mehreren Lokalisierungskandidaten und Sicherheitsstufe; Quelle OpenBible (CC BY); Alternativkandidaten für umstrittene Orte: #118 (M4) | M1 |
| FR-03 | #10 | Zeitangaben **immer Spannen**, **katholische Chronologie**; Urgeschichte **symbolisch 2200–2101 v. Chr.**, als „symbolisch" gekennzeichnet | M1 |
| FR-04 | #11 | Ortsvererbung innerhalb des **Erzählstrangs**; endet am Strang- oder Buchende, nicht an Kapitelgrenzen | M2 |
| FR-05 | #12 | Belegpflicht für Koordinaten, Datierungen, Grenzen | M1 |
| FR-06 | #13 | **73 Bücher**; je Buch Overlay ja/nein | M1 |
| FR-07 | #14 | Routen für Reisen und Feldzüge, Verlauf zwischen Stationen gestrichelt | M2 |
| FR-08 | #51 | **Erzählstränge** mit Folge-Modus | M2 |
| FR-09 | #52 | **Aufenthalte** in Timeline und Karte | M2 |

### 4.2 Karte (Epic #2)

| ID | Issue | Anforderung | Meilenstein |
|---|---|---|---|
| NFR-10 | #60 | Gestaltung **klassischer Bibelatlas**, kein dunkler Modus; Abnahme der Referenz-Screenshots vor weiteren Oberflächen | M1 |
| FR-10 | #15 | MapLibre GL JS 6; Basiskarte (PMTiles), GISCO, Natural-Earth-Relief, Schrift Literata (MapLibre zeichnet die Glyphen selbst) – alles selbst gehostet | M1 |
| S-01 | #63 | Spike: PMTiles auf IONOS Deploy Now | M0 |
| FR-17 | #48 | Heutige Länder und Grenzen nach **Eurostat GISCO** (EU-Sicht); **alle Beschriftungen deutsch, nur lateinische Schrift**; keine Grenzen unter Staatsebene | M1 |
| FR-17a | #103 | Eigene Gewässernamen (Meere, Seen, große Flüsse) und Flusslinien im Atlas-Maßstab; Flussnamen wiederholen sich entlang des ganzen Flusses (#125, M2) | M1 |
| FR-17b | #124 | **Städte und Orte beschriftet:** heutige Städte gestaffelt nach Zoomstufe aus der OSM-Basiskarte, vom biblischen Ort auch ohne Farbe unterscheidbar; jeder einzelne Marker trägt den Ortsnamen; gleicher Name in der Nähe nur einmal, am Marker | M2 |
| FR-11 | #16 | Grundlayout am Handy (Karte vollflächig, Bottom Sheet), Startansicht. Bottom Sheet im Hochformat mit **drei Stufen**: Ruhe (nur Griff), eingeklappt (Titel und Knopfleiste, Karte ca. 75–80 %), offen (ganzes Detail); rastet immer auf einer Stufe ein; nur ✕ oder Zurück schließen das Ereignis. **Knopfleiste** ‹ › Teilen fest am unteren Rand des Sheets. **Quellenangabe (©) und ⓘ** als kleine Knöpfe am Kartenrand statt im Sheet (#122, M2) | M1 |
| FR-12 | #17 | Marker, Cluster; Ort mit mehreren Ereignissen → chronologische Auswahlliste, folgt dem Buchfilter | M1 |
| FR-13 | #18 | Ereignis-Detailansicht | M1 |
| FR-14 | #19 | Unsicherheit sichtbar (nicht nur über Farbe) | M1 |
| FR-14a | #114 | Andere Lokalisierungen eines umstrittenen Orts im Detail auf der Karte einblenden; nur nach bewusstem Einblenden, ohne Farbe von normalen Markern unterscheidbar; Kandidaten aus #118 | M4 |
| FR-15 | #20 | Deutsche URL-Pfade; alte bibleland-Links liefern nie 404 | M1 |
| FR-18 | #55 | Ereigniskategorien mit Symbolen wie im Mock-up | M1 |
| FR-16 | #21 | Suche | Später |
| FR-19 | #68 | Link-Vorschau beim Teilen, eigene Seiten je Ereignis | Später |

### 4.3 Timeline und Buchfilter (Epic #3)

| ID | Issue | Anforderung | Meilenstein |
|---|---|---|---|
| FR-20 | #22 | Buchfilter, Mehrfachauswahl, Einschluss | M2 |
| FR-21 | #23 | Timeline, **chronologisch** | M2 |
| FR-22 | #24 | Karte und Timeline gekoppelt | M2 |
| FR-25 | #53 | Buchansicht: Zeitspanne, nummerierte Ereignisse, Vor/Zurück. Die Zeitspanne wird im Build aus den Ereignissen des Buchs berechnet, bei Briefen aus dem Abfassungsereignis; Bücher ohne Ereignisse haben keine Zeitspanne | M2 |
| FR-23 | #25 | Zusätzlicher Modus Erzählreihenfolge | Später |
| FR-24 | #26 | Eigene Listenansicht ohne Karte | Später |

### 4.4 Grenzen-Overlay (Epic #4)

| ID | Issue | Anforderung | Meilenstein |
|---|---|---|---|
| FR-30 | #27 | Grenzdaten: Quelle und Abdeckung klären (Cliopatria, bibleland-Material, Eigenzeichnung) | M3 |
| FR-31 | #28 | Politische Einheiten als Zeitscheiben; Schwerpunkt Königszeit mit ereignisgenauen Grenzzuständen | M3 |
| FR-34 | #54 | **Kartenstände**, wiederverwendbar über Bücher; Startstand „Zeit Jesu" | M3 |
| FR-32 | #29 | Darstellung wie Mock-up, Legende, Lesbarkeit | M3 |
| FR-33 | #30 | Overlay folgt Ereignis, Buch und Erzählstrang | M3 |

Kein Overlay für: Ijob, Psalmen, Sprichwörter, Kohelet, Hohelied, Weisheit, Jesus Sirach, Klagelieder.

### 4.5 Bibeltext (Epic #5)

| ID | Issue | Anforderung | Meilenstein |
|---|---|---|---|
| FR-40 | #31 | **Elberfelder 1905 (unrevidiert)**, gemeinfrei, urtextnah übersetzt. Stellenangaben folgen immer der Zählung des angezeigten Textes: Elberfelder in englischer Zählung (KJV), Allioli/Arndt und Zusätze zu Ester/Daniel in Vulgata-Zählung | M1 |
| FR-41 | #32 | Ausgeliefert werden **nur Schlüsselverse**; Volltext nur im Build | M1 |
| FR-42 | #33 | Detail: **Schlüsselvers als Text + „Die ganze Erzählung: Buch X–Y"**, kein Aufklappen | M1 |
| FR-44 | #35 | Deuterokanonische Bücher und Zusätze zu Ester/Daniel: **Allioli/Arndt 1914** (nur Schlüsselverse) | M4 |

Kein griechischer oder hebräischer Originaltext und keine zusätzliche Wort-für-Wort-Übersetzung (keine frei verwendbare, anerkannte Quelle verfügbar).

### 4.6 Daten und Qualität (Epic #6)

| ID | Issue | Anforderung | Meilenstein |
|---|---|---|---|
| FR-51 | #37 | `npm run validate`: Schema + alle Prüfregeln aus `schema/README.md`; bricht den Build | M0 |
| FR-55 | #59 | Qualitätsregeln für den von Claude Code erstellten Erstbestand (nur Wiedergabe, Belegpflicht, nichts schätzen) | M1 |
| FR-54 | #56 | Übernahme der bibleland-Daten mit Umbau | M1 |
| FR-50 | #36 | Erfassung **aller 73 Bücher**; Veröffentlichung erst, wenn alle erfasst sind | M4 |
| FR-52 | #38 | Neue Ereignisse ohne Code erfassen (Issue-Formular) | Später |

---

## 5. Nicht-funktionale Anforderungen (Epic #7)

| ID | Issue | Inhalt | Meilenstein |
|---|---|---|---|
| NFR-08 | #50 | **Mobile first als Abnahmeregel**; Referenzgeräte **Galaxy S25 und iPhone 15+**; Abnahme durch den Stakeholder je Meilenstein. **Querformat** am Handy und breite Bildschirme: Sheet als Seitenleiste links (ca. ⅓ der Breite), Karte rechts, gleiche Komponenten, Schließen über ✕, Safe Areas seitlich; Drehen behält Ereignis, Kartenausschnitt und Adresse (#123, M2) | M0 |
| NFR-09 | #57 | Wartbarkeit und **Clean Code**: Vue mit `<script setup>`, kein globaler Store, Feature-Module, Lint-Grenzen, `knip` | M0 |
| NFR-07 | #49 | Lizenzen: kostenlos und rechtmäßig; Seite bleibt nicht-kommerziell | M0 |
| NFR-06 | #45 | IONOS Deploy Now, Workflows und `.htaccess` aus bibleland; Staging = IONOS-Staging-Deployment des Branches `dev`; `main` erst zum Release | M0 |
| NFR-01 | #40 | **Leichtgewichtig:** flüssig ab **Galaxy S10 / iPhone 11** und auf ca. 6 Jahre alten Laptops; LCP < 2,5 s, JS < 150 kB ohne MapLibre, ≥ 30 fps; in der CI mit CPU-Drosselung geprüft: Script ≤ 460 kB und Gesamt ≤ 610 kB (je mit MapLibre) brechen den Build ab, LCP und TBT nur Warnung; jede Erhöhung nur mit Begründung im PR | M0 |
| NFR-03 | #42 | Browser: aktuelle und vorherige Hauptversion, WebGL2 erforderlich | M0 |
| DOC-01 | #46 | Abgrenzung in `docs/scope.md` | M0 |
| S-02 | #64 | Spike: Kartenausschnitte offline speichern | M0 |
| NFR-05 | #44 | Vorerst nur Deutsch | M1 |
| NFR-04 | #43 | Offline als installierbare PWA | M4 |
| NFR-11 | #61 | Impressum, Datenschutz, **keine fremden Server, keine Cookies**; Statistik über IONOS ohne Code | M4 |
| NFR-02 | #41 | Barrierefreiheit WCAG 2.2 AA | M4 |
| R-01 | #66 | Umstellung biblego.info von bibleland auf BibleGo | M4 |

---

## 6. Datenmodell

Verbindlich: **`schema/`** (JSON Schema Draft 2020-12) mit `schema/README.md`. Beispieldaten in `data/examples/`.

| Entität | Datei | Kern |
|---|---|---|
| Buch | `data/books.json` | 73 Bücher, Overlay ja/nein |
| Ort | `data/places.json` | Kandidaten mit Koordinate und Beleg, Sicherheitsstufe |
| Ereignis | `data/events.json` | Schlüsselereignis, `refs` (Erzählspanne), `key_verse`, Spanne, Kategorie, Erzählstrang |
| Erzählstrang | `data/stories.json` | geordnete Ereignisse, optional Route |
| Route | `data/routes.json` | Reise oder Feldzug |
| Aufenthalt | `data/stays.json` | Ort von Start- bis Endereignis |
| Politische Einheit | `data/polities.json` | Fläche je Zeitscheibe, deutscher Name |
| Kartenstand | `data/map-states.json` | Satz von Einheiten, gültig ab Jahr oder Ereignis |
| Person | `data/persons.json` | nur Daten |
| Quelle | `data/sources.json` | Lizenz aus der Allowlist |
| Übersetzung | `data/translations.json` | Abdeckung je Buch |

**Abgeleitet im Build** (nicht gespeichert): geerbter Ort, chronologische Reihenfolge, gültiger Kartenstand je Ereignis, Nummerierung je Buch, Zeitspanne je Buch.

---

## 7. Entscheidungen

| Thema | Entscheidung |
|---|---|
| Vorgänger | BibleGo ersetzt bibleland; Domain biblego.info wird übernommen |
| Zielgruppe | Christen, die die Bibel gelesen haben |
| Umfang | **Alle 73 Bücher**, kein Pilot; Veröffentlichung erst mit allen Büchern |
| Kanon | 73 Bücher: 66 + Tobit, Judit, 1/2 Makkabäer, Weisheit, Jesus Sirach, Baruch; Zusätze zu Ester und Daniel |
| Granularität | Schlüsselereignisse; Auswahl durch Claude Code |
| Inhaltserstellung | Erstbestand allein durch Claude Code nach FR-55 |
| Datierung | Spannen, katholische Chronologie (Martyrologium Romanum); Urgeschichte symbolisch 2200–2101 v. Chr. |
| Ortsvererbung | innerhalb des Erzählstrangs, bis Strang- oder Buchende |
| Übersetzung | Elberfelder 1905 (66 Bücher) + Allioli/Arndt 1914 (deuterokanonisch); keine eigene Übersetzung, kein Urtext |
| Bibeltext-Anzeige | Schlüsselvers + Angabe der Erzählspanne |
| Namen | Buchnamen und -abkürzungen nach der Einheitsübersetzung (Genesis, 2 Samuel, Gen, 2 Sam); Personen- und Ortsnamen nach der Elberfelder 1905, in deuterokanonischen Büchern nach Allioli/Arndt 1914 (Tarah statt Terach); je Person ein Hauptname (häufigste Schreibung), andere Schreibungen als Aliase; weicht der Elberfelder-Name deutlich vom gängigen ab, steht dieser in Klammern dahinter, z. B. Melite (Malta), außer bei in Bibelkreisen bekannten Namen (Babel, Kores); gilt für die Daten, nicht nur die Anzeige (#111) |
| Basiskarte | Atlas-Stil; heutige Grenzen nach Eurostat GISCO (EU-Sicht); alles deutsch, lateinische Schrift |
| Overlay | im ersten Release; Startstand „Zeit Jesu"; Schwerpunkt Königszeit; Kartenstände wiederverwendbar |
| Startansicht | Karte mit allen Ereignissen |
| Mehrere Ereignisse am Ort | chronologische Auswahlliste |
| Suche | später |
| Sprache | vorerst nur Deutsch |
| Offline | PWA im ersten Release |
| Lizenzen | kostenlos und rechtmäßig; nicht-kommerziell |
| Recht | Impressum, Datenschutz, keine Cookies, kein Cookie-Banner |
| Statistik | IONOS-Besucherstatistik, kein Code |
| Hosting | IONOS Deploy Now, Workflow aus bibleland |
| Technik | Vue 3 + Vite + TypeScript, MapLibre GL JS 6 (ADR 0001) |
| Abnahmegeräte | Samsung Galaxy S25 und iPhone 15 oder neuer (Test durch den Stakeholder) |
| Mindestgeräte | ab Samsung Galaxy S10 und iPhone 11, Laptops ca. 6 Jahre alt; ältere werden nicht unterstützt; in der CI simuliert |
| Abnahme | Stakeholder testet am Ende jedes Meilensteins auf der Staging-Adresse (Branch `dev`) mit beiden Geräten |
| Branches | Entwicklung auf `dev` (Staging); `main` = biblego.info, erst mit dem Release (R-01) |
| Link-Vorschau / Suchmaschinen-Seiten | später (#68) |
| „Fehler melden" | nicht vorgesehen |
| Wissensnetz, Personenseiten | später |

### Noch zu klären (blockiert nicht den Start)

| Thema | Wann | Issue |
|---|---|---|
| PMTiles auf IONOS (Range-Anfragen, Größe, Ablage) | M0 | #63 |
| Offline-Speicherung von Kartenausschnitten | M0 | #64 |
| Grenzdaten-Abdeckung und Eigenzeichnungsaufwand | vor M3 | #27 |
| Serifenschrift und Gestaltungsleitfaden | Beginn M1 | #60 |

---

## 8. Nicht im ersten Release

Siehe `docs/scope.md` (DOC-01, #46). Kurz: Suche, Link-Vorschau beim Teilen, Erzählreihenfolge-Modus, eigene Listenansicht, Erfassung ohne Code, Personenseiten, Wissensnetz, Offline-Komplettdownload, weitere Sprachen. Nicht vorgesehen: Nutzerkonten, Kommentare, „Fehler melden", Deutungen, Urtext, App-Store-Apps, Werbung, Tracking.

---

## 9. Risiken

| Risiko | Wirkung | Gegenmaßnahme |
|---|---|---|
| Ganze Bibel inkl. Overlay ohne Pilot | Release-Termin schwer planbar | Kartenstände wiederverwenden; Aufwand nach den ersten Büchern neu schätzen |
| Grenzdaten für die Antike lückenhaft | Viel Eigenzeichnung (Königszeit, römische Provinzen) | Abgleich #27 vor M3; `schematic` kennzeichnen |
| KI-erstellter Erstbestand ohne Redaktion | Fehler, Deutungen, falsche Koordinaten | Regeln und automatische Prüfungen (FR-55, FR-51); unabhängiger zweiter Durchgang je Buch-PR |
| PMTiles auf IONOS nicht auslieferbar | Kartenkonzept muss angepasst werden | Spike #63, Ausweichweg Einzelkacheln |
| Falsche Elberfelder-Fassung | Urheberrechtsverstoß | Fassung verifizieren (FR-40) |
| Abweichende Verszählung (Vulgata) | Falsche Stellen bei Ester/Daniel-Zusätzen | Referenzauflösung testen (FR-44) |
| Wiederholung der bibleland-Probleme | Neubau wird erneut unwartbar | NFR-08, NFR-09, `CLAUDE.md`, Lint-Grenzen, Umfang nur über Issues |
| Spätere Kommerzialisierung | GISCO-Grenzen nur nicht-kommerziell | `commercial_use` je Quelle prüfen |
| Ortsdaten nur für 66 Bücher (OpenBible) | Orte der deuterokanonischen Bücher fehlen | Eigenerfassung mit Belegen |

---

## Änderungshistorie

| Version | Datum | Änderung |
|---|---|---|
| 0.1–0.15 | 2026-12-08 | Erarbeitung in Abstimmungsrunden mit dem Stakeholder: Ziel, Zielgruppe, Kanon, Übersetzung, Datierung, Ortsvererbung, Overlay, Basiskarte, Lizenzen, Recht, Offline, Hosting, Nachfolge von bibleland, Datenmodell (PR #58), Architektur (ADR 0001, Vue 3) |
| **1.13** | 2026-12-14 | Abnahme M1 (`docs/abnahme/m1.md`): abgenommen mit Auflagen. FR-11: Bottom Sheet mit drei Stufen, feste Knopfleiste, Quellenangabe und ⓘ am Kartenrand (#122); NFR-08: Querformat als Seitenleiste (#123); FR-17b neu: Städte und Orte beschriftet (#124); FR-17a (#103) in Tabelle 4.2 nachgetragen, Flussnamen entlang des Flusses (#125). Dazu die Mängel Legende (#120) und englische Beschriftung (#121): Beschriftet wird nur mit `name:de` oder eigenen Daten, ohne Ausweichen auf `name:latin` oder `name:en`; fehlt der deutsche Name, entfällt die Beschriftung, wichtige Namen werden in den eigenen Daten nachgetragen (CLAUDE.md, ADR 0001 und `docs/design.md` angepasst). Diese Issues kommen in M2 vor allen anderen, in der Reihenfolge #120–#125 |
| 1.12 | 2026-12-14 | FR-02: Orte mit `confidence: "disputed"` bekommen mindestens zwei belegte Kandidaten aus der Forschung; die Detailansicht nennt die Alternativen mit Namen, in der Standardansicht steht der Marker nur an der Hauptlage; `npm run validate` warnt bei nur einem Kandidaten. Eigenes Issue in M4 (#118, Abnahme M1, Befund B-1). FR-14a (#114, M4) in Tabelle 4.2 nachgetragen: Alternativen auf der Karte nur nach bewusstem Einblenden, baut auf #118 auf |
| 1.11 | 2026-12-13 | Namen: Buchnamen und -abkürzungen nach der Einheitsübersetzung, die bisherigen als Aliase; Personen- und Ortsnamen nach der Elberfelder 1905 (deuterokanonisch: Allioli/Arndt 1914), je Person ein Hauptname, andere Schreibungen als Aliase; deutlich abweichende Namen mit dem gängigen in Klammern, z. B. Melite (Malta) (#111) |
| 1.10 | 2026-12-12 | NFR-01: Lighthouse-Grenzen mit Karte. MapLibre zählt nicht zum JS-Budget von 150 kB, daher Script ≤ 460 kB und Gesamt ≤ 610 kB (je Budget plus MapLibre) als harte Grenzen. LCP (2,5 s) und TBT (200 ms) in der CI nur als Warnung: Die GitHub-Rechner haben keine Grafikkarte, WebGL läuft dort in Software, und die Werte schwanken stark (TBT 1,6–4,2 s, LCP 0,75–2,75 s bei gleichem Stand). Start und Reaktion prüft die Abnahme auf den Geräten, INP misst #73. Jede spätere Erhöhung nur mit Begründung im PR (#15, #40) |
| 1.9 | 2026-12-11 | FR-10: keine eigenen Glyphen-Dateien; MapLibre 6 zeichnet die Kartenbeschriftung selbst aus den Literata-Schriftdateien (#15) |
| 1.8 | 2026-12-10 | FR-04 Ortsvererbung (#11) in M2 statt M1, wie im Issue bereits verschoben |
| 1.7 | 2026-12-10 | Statt einer Stichprobe durch den Stakeholder prüft je Buch-PR ein unabhängiger zweiter Durchgang (eigener Agent ohne Kenntnis der Erstellung) alle Zusammenfassungen gegen die Wiedergaberegel; Befunde werden vor dem Merge behoben (FR-55, #59) |
| 1.6 | 2026-12-09 | Verszählung: Stellenangaben folgen immer der Zählung des angezeigten Textes; die Elberfelder 1905 zählt englisch (`kjv` statt `masoretic` im Schema), Allioli/Arndt und die Zusätze zu Ester/Daniel nach der Vulgata (FR-40, #31) |
| 1.5 | 2026-12-09 | Zeitspanne je Buch wird im Build aus den Ereignissen berechnet (bei Briefen aus dem Abfassungsereignis) statt in `data/books.json` gespeichert; Bücher ohne Ereignisse haben keine Zeitspanne (FR-06, FR-25, #13) |
| 1.4 | 2026-12-08 | Staging über IONOS-Staging-Deployment des Branches `dev` statt dev.biblego.info; `main` bis zum Release unverändert; Lizenzinhaber Markus Tuma |
| 1.3 | 2026-12-08 | Klärungen aus der Durchsicht durch Claude Code: Urgeschichte präzisiert (Gen 1,1–11,26), Prüfregeln in Datensatz- und Vollständigkeitsregeln getrennt, Ankerpunkte über Bibelstellen definiert, Laufzeit-Leistungstests in eigenes Issue, Quellenseite zu NFR-11 |
| 1.2 | 2026-12-08 | Leichtgewichtigkeit als Leitprinzip; Mindestgeräte Galaxy S10, iPhone 11, ältere Laptops; Prüfung per CPU-Drosselung in der CI |
| 1.1 | 2026-12-08 | Referenzgeräte Galaxy S25 und iPhone 15+; Abnahme je Meilenstein durch den Stakeholder; Link-Vorschau später (#68); keine Fehlermeldefunktion |
| 1.0 | 2026-12-08 | Bereinigte Fassung als Basis für die Umsetzung: alle Annahmen bestätigt, alle Issues auf Endstand konsolidiert, Meilensteine M0–M4 und „Später" zugeordnet, überholte Varianten entfernt (FR-43 und FR-53 entfallen, FR-60 ohne Code), R-01 (#66) ergänzt |
