# BibleGo – Anforderungsdokument

| | |
|---|---|
| **Version** | 0.15 (Entwurf) |
| **Datum** | 2026-12-08 |
| **Repository** | https://github.com/prostian/biblego |
| **Stakeholder / Product Owner** | Markus |
| **Status** | Zielgruppe, Datierung, Overlay-Umfang, Basiskarte und Lizenzgrundsatz festgelegt. Umfang: gesamte Bibel (73 Bücher), kein Pilot. Offen: Overlay-Datenabdeckung, mehrere Annahmen zur Bestätigung (siehe §7). |

---

## 1. Projektziel

> **Vorgänger:** BibleGo **ersetzt bibleland** (github.com/prostian/bibleland, biblego.info). Die Idee ist dieselbe. bibleland ist nicht mehr gut änderbar, Mobile first war dort nicht mehr nachrüstbar. BibleGo wird per Requirements Engineering neu aufgebaut; die Daten von bibleland sind Startbestand (FR-54), der Code wird nicht übernommen. Lehren daraus: NFR-09.

Eine Website, die eine Weltkarte zeigt und darauf markiert, **wo laut biblischer Erzählung welches Ereignis stattgefunden hat**. Ergänzt um eine Timeline, einen Filter nach biblischen Büchern, die Anzeige der zugehörigen Bibelstellen und ein Overlay der damaligen politischen Grenzen.

**Leitprinzipien aus der Stakeholder-Vorgabe:**

1. **Mobile first** – nicht „responsiv auch auf dem Handy", sondern vom Handy aus entworfen. Hauptnutzung erfolgt am Handy. Mobile first ist **Abnahmeregel für jedes Feature** (NFR-08): zuerst für 360 px entworfen, bei 320 px voll bedienbar, einhändig, ohne Hover, auf echten Geräten getestet.
2. **„Laut Erzählung"** – die Website gibt wieder, was der Text sagt, und markiert, wo das historisch unsicher oder umstritten ist. Sie entscheidet keine Streitfragen stillschweigend.
3. **Freie Daten** – alle verwendeten Daten (Bibeltext, Karte, Orte, Grenzen) sind frei verwendbar; nichts Kommerzielles, nichts mit Nutzungsbeschränkung (NFR-07).
4. **Lesbar auf Deutsch** – alle Kartenbeschriftungen deutsch und in lateinischer Schrift (FR-17).

---

## 2. Zielgruppe und Nutzungskontext

**Entschieden (2026-12-08):** Primäre Zielgruppe sind **Christen, die die Bibel gelesen haben** und die Ereignisse geografisch sehen möchten.

Folgen für die Anforderungen:
- Die Nutzer kennen die Erzählungen. Die Seite muss sie nicht nacherzählen, sondern **verorten**: wo, wann, unter welcher Herrschaft
- Einstieg über bekannte Erzählungen und Bibelstellen ist wichtiger als ein geführter Rundgang (FR-16 Suche gewinnt an Gewicht)

**Hauptnutzungen (entschieden):**
1. **Erzählung verfolgen** – Reise Abrahams, Reisen des Paulus, Feldzüge (FR-08 Erzählstränge, FR-07 Routen)
2. **Nachschlagen** – wo fand ein Ereignis statt, und wie sahen die Grenzen damals aus? Wichtigster Anwendungsfall: **die Königebücher** mit ihren vielen Kriegen und Grenzänderungen

**Startansicht (entschieden):** Karte mit allen Ereignissen. Buchauswahl oder Einstiegserzählung als Startseite sind vorerst ausgeschlossen.

**Weitere Kernabläufe (entschieden):**
- **Buch wählen** → Zeitspanne des Buchs sichtbar, Ereignisse chronologisch nummeriert auf der Karte, Vor/Zurück (FR-25)
- **Ort mit mehreren Ereignissen** → chronologisch sortierte Auswahlliste (am Handy im Bottom Sheet) → Ereignis → Bibelvers (FR-12)
- **Aufenthalte** sichtbar machen, z. B. Josef und Israel in Ägypten ab Gen 39 bis Buchende (FR-09)

**Referenz-Mock-up:** `docs/mockups/mockup-overlay-v1.png` – maßgeblich für die Overlay-Darstellung (FR-34) und die Ereignissymbole (FR-18). Die Basiskarte im Mock-up erfüllt FR-17 **nicht** (nichtlateinische Beschriftung) und ist dafür kein Vorbild.
- Hauptgerät ist das Handy, typischer Moment: beim oder nach dem Lesen nachschlagen
- Keine Anmeldung, keine Hürde
- Fachwissenschaftliche Tiefe (Quellenapparat, Alternativlokalisierungen) bleibt verfügbar, ist aber nicht der Vordergrund

---

## 3. Systemüberblick

```
┌──────────────────────────────────────────┐
│  Karte (MapLibre)                        │
│   ├── Ereignis-Marker (geclustert)       │
│   ├── Routen (LineStrings)               │
│   └── Grenzen-Overlay (Polygone, Zeit)   │
├──────────────────────────────────────────┤
│  Timeline (Erzählreihenfolge / Chrono)   │
├──────────────────────────────────────────┤
│  Bottom Sheet: Ereignis-Detail           │
│   └── Bibelstelle + Text                 │
└──────────────────────────────────────────┘
        ▲            ▲             ▲
    events.json  places.json  polities.json
                      +
                 bible/<translation>/
```

Datenhaltung statisch, keine Serverlogik. Auslieferung über IONOS Deploy Now unter biblego.info (NFR-06).

Technische Grundarchitektur: **ADR 0001** (`docs/adr/0001-architektur.md`) – **Vue 3 + Vite + TypeScript**, MapLibre 6, selbst gehostete Kartendaten, Ordnerstruktur, Qualitätssicherung.

---

## 4. Funktionale Anforderungen

### 4.1 Datenmodell und Datenbasis

| ID | Anforderung | MVP |
|---|---|---|
| FR-01 | Ereignis-Entität — **entschieden: nur Schlüsselereignisse** (Ortswechsel, Schlacht, Herrschaftswechsel), nicht jede Erzähleinheit | ja |
| FR-02 | Ort-Entität mit Alias- und Unsicherheitsmodell (mehrere Koordinaten-Kandidaten je Ort) | ja |
| FR-03 | Datierungsmodell — **entschieden: immer Spanne, katholische Chronologie** (Ankerpunkte Martyrologium Romanum) | ja |
| FR-04 | Ortsvererbung — Abbruch am **Ende des Erzählstrangs** oder Buchende (angepasst, Bestätigung offen) | ja |
| FR-05 | Quellen- und Belegmodell | – |
| FR-06 | Kanon-Umfang und Buchregister — **entschieden: katholisch, 73 Bücher** | ja |
| FR-07 | Reiserouten und Feldzüge als Geometrie, mit Richtung | ja |
| FR-08 | **Erzählstränge verfolgen** (Folge-Modus mit Vor/Zurück, Overlay wechselt mit) | ja |
| FR-09 | **Aufenthalte** (Zeitraum an einem Ort, z. B. Israel in Ägypten) in Timeline und Karte | ja |

### 4.2 Interaktive Karte

| ID | Anforderung | MVP |
|---|---|---|
| FR-10 | Kartenstack und Kartengrundlage festlegen | ja |
| FR-11 | Mobile-first Grundlayout; **Startansicht = Karte mit allen Ereignissen** | ja |
| FR-12 | Marker, Clustering; **Ort mit mehreren Ereignissen → chronologische Auswahlliste** | ja |
| FR-13 | Ereignis-Detailansicht | ja |
| FR-14 | Unsicherheit visuell kennzeichnen | – |
| FR-15 | Deep-Links und URL-State; **deutsche Pfade wie bibleland** (`/ereignis/`, `/ort/`, `/buch/`, `/erzaehlung/`), alte Links leiten weiter | – |
| FR-16 | Suche nach Ort, Ereignis und Bibelstelle — **später** (nicht im ersten Release) | – |
| FR-18 | Ereigniskategorien mit Symbolen (aus Mock-up, Annahme) | – |
| FR-17 | Basiskarte: heutige Länder und Grenzen nach **Eurostat GISCO**, deutsche Namen, lateinische Schrift, gut lesbar | ja |

### 4.3 Timeline und Buchfilter

| ID | Anforderung | MVP |
|---|---|---|
| FR-20 | Buchfilter mit Mehrfachauswahl | ja |
| FR-21 | Timeline-Komponente (mobile-first) | ja |
| FR-22 | Synchronisation Karte ↔ Timeline | ja |
| FR-23 | Umschalten Erzählreihenfolge / absolute Chronologie | – |
| FR-24 | Ereignisliste als Alternative zur Karte | – |
| FR-25 | **Buchansicht**: Zeitspanne des Buchs, Ereignisse chronologisch nummeriert | ja |

### 4.4 Historisches Grenzen-Overlay

| ID | Anforderung | MVP |
|---|---|---|
| FR-30 | Datenquelle für historische Grenzen evaluieren (**kritischer Pfad**) | ja |
| FR-31 | Zeitscheiben-Modell, deutsche Namen Pflicht; **ereignisgenaue Grenzzustände für die Königszeit** | ja |
| FR-32 | Overlay-Rendering, Legende und Transparenz | ja |
| FR-33 | Overlay an Erzählung und Timeline koppeln | ja |
| FR-34 | **Wiederverwendbare Kartenstände** über Bücher hinweg; Darstellung wie Mock-up | ja |

### 4.5 Bibeltext

| ID | Anforderung | MVP |
|---|---|---|
| FR-40 | Bibelübersetzung und Lizenz — **entschieden: Elberfelder 1905 (unrevidiert), gemeinfrei** | ja |
| FR-41 | Bibeltext: **ausgeliefert werden nur Schlüsselverse**; Volltext nur im Build zur Prüfung | – |
| FR-42 | Bibeltext in der Detailansicht — **nur Schlüsselvers als Text, darunter „Die ganze Erzählung: Buch X–Y“**; kein Aufklappen | ja |
| FR-43 | Fallback: Referenz mit externem Link | ja |
| FR-44 | Deuterokanonische Bücher — **entschieden: Hybrid Elberfelder 1905 + Allioli/Arndt 1914** | ja |

### 4.6 Datenerfassung und Qualitätssicherung

| ID | Anforderung | MVP |
|---|---|---|
| FR-54 | **Datenübernahme aus bibleland** (322 Ereignisse, 175 Orte, 11 Reisen, 11 Grenzepochen) mit Umbau | ja |
| FR-55 | **Qualitätsregeln für den KI-erstellten Erstbestand** (nur Wiedergabe, keine Deutung; jede Angabe belegt; nichts schätzen) | ja |
| FR-60 | Nutzungsstatistik — **IONOS Besucherstatistik** (zählt Besuche und Einstiegsseiten, keine Klicks innerhalb der App) | – |
| FR-50 | Datenerfassung **gesamte Bibel, 73 Bücher**, Schlüsselereignisse; Parallelberichte als ein Ereignis | ja |
| FR-51 | Schema-Validierung in CI | – |
| FR-52 | Beitrags-Workflow für neue Ereignisse | – |
| FR-53 | Review-Prozess für strittige Einträge | – |

---

## 5. Nicht-funktionale Anforderungen

| ID | Anforderung | Zielwert / Inhalt |
|---|---|---|
| NFR-01 | Performance mobil | LCP < 2,5 s auf 4G/Mittelklasse-Android; JS initial < 150 kB gz; Karte ≥ 30 fps |
| NFR-02 | Barrierefreiheit | WCAG 2.2 AA; vollständige Nutzung ohne Karte möglich |
| NFR-03 | Geräte-/Browser-Support | iOS Safari, Chrome Android, Chrome/Edge, Firefox – je letzte 2 Versionen; Fallback ohne WebGL |
| NFR-04 | Offline | **PWA im ersten Release:** installierbar, Daten und angesehene Kartenausschnitte offline; Komplett-Download später |
| NFR-05 | Mehrsprachigkeit | **Vorerst nur Deutsch**; Datenmodell bleibt i18n-fähig |
| NFR-06 | Hosting | **IONOS Deploy Now**, statisch, kein Backend; Workflows und `.htaccess` aus bibleland; Build: Node 22, `npm ci` → `npm run validate` → `npm run build` → `./dist`; `main` → biblego.info, Staging → dev.biblego.info |
| NFR-10 | Gestaltung | **Klassischer Bibelatlas**: Papierton, Schummerung, Serifenschrift; Lesbarkeit vor Anmutung |
| NFR-11 | Recht und Datenschutz | Impressum, Datenschutzerklärung, **keine Anfragen an fremde Server**, keine Cookies, kein Cookie-Banner |
| NFR-09 | Wartbarkeit | Mobile first ab Commit 1; Feature-Module; Daten getrennt vom Code; Größengrenzen; Kartenbibliothek hinter eigener Schnittstelle; Regeln in `CLAUDE.md` |
| NFR-08 | Mobile first als Abnahmeregel | Definition of Done für jedes UI-Issue; Referenzgeräte; CI testet mobil als Standard |
| NFR-07 | Lizenzpolitik | Alle Daten kostenlos und rechtmäßig nutzbar; NC zulässig, solange die Seite nicht-kommerziell bleibt; nichts Kostenpflichtiges; Quellenseite in der App; CI prüft Lizenz je Datei |

---

## 6. Datenmodell-Skizze

> **Verbindlich ist ab v0.1 des Datenmodells `schema/` (PR #58).** Die Skizzen unten dienen nur der Übersicht; bei Abweichungen gilt das Schema.

### 6.1 Ereignis (`event`)

```jsonc
{
  "id": "gen-12-abram-zieht-nach-kanaan",
  "title":   { "de": "Abram zieht nach Kanaan" },
  "summary": { "de": "Abram verlässt Haran und zieht nach Kanaan." },
  "refs": [{ "book": "gen", "chapter": 12, "verse_from": 1, "verse_to": 9 }],
  "book": "gen",
  "narrative_order": 120,
  "story_id": "reise-abrahams",
  "place_id": "sichem",
  "place_origin": "explicit",          // explicit | inherited | unknown
  "inherit_confidence": null,          // nur bei place_origin = inherited
  "date": {
    "earliest": -2100, "latest": -1700,
    "display": "21.–18. Jh. v. Chr.",
    "precision": "century",            // year|decade|century|era|undatable
    "default_scheme": "katholisch",
    "schemes": [ { "name": "...", "year": -2091, "source": "..." } ]
  },
  "people": ["abram", "sarai", "lot"],
  "polity_id": null,
  "tags": ["wanderung", "verheissung"],
  "sources": [{ "type": "bible", "ref": "Gen 12,5" }]
}
```

### 6.2 Ort (`place`)

```jsonc
{
  "id": "sinai",
  "name": { "de": "Berg Sinai" },
  "aliases": ["Horeb", "Gottesberg"],
  "type": "mountain",
  "confidence": "disputed",            // secure|probable|disputed|unknown
  "primary_candidate": "jebel-musa",
  "candidates": [
    { "id": "jebel-musa",  "lat": 28.539, "lon": 33.975,
      "confidence": "probable", "label": "Jebel Musa (traditionell)", "source": "..." },
    { "id": "jebel-al-lawz", "lat": 28.655, "lon": 35.303,
      "confidence": "disputed", "label": "Jebel al-Lawz (Nordwestarabien)", "source": "..." }
  ],
  "modern_name": "Sinai-Halbinsel, Ägypten"
}
```

### 6.3 Politische Einheit (`polity`, Zeitscheibe)

```jsonc
{
  "id": "neuassyrisches-reich-700",
  "name": { "de": "Assyrien" },
  "kind": "empire",                    // empire|kingdom|province|city_state|tribal_area
  "valid_from": -722, "valid_to": -680,
  "confidence": "reconstructed",       // attested|reconstructed|schematic
  "geometry": { "type": "MultiPolygon", "coordinates": [] },
  "source": { "type": "dataset", "name": "Cliopatria", "license": "CC BY-SA 4.0" }
}
```

### 6.4a Aufenthalt (`stay`) und Kartenstand (`map_state`)

```jsonc
{ "id": "israel-in-aegypten", "place_id": "aegypten",
  "start_event": "gen-39-josef-bei-potifar", "end_event": null, "continues_in": "ex" }

{ "id": "um-720-v-chr", "valid_from_event": "2koen-17-fall-samarias",
  "polity_ids": ["assyrien-720", "juda-720", "aegypten-720", "medien-720"] }
```

Buch (`books.json`) erhält zusätzlich `time_span` und `overlay: true|false`.

### 6.4 Erzählstrang (`story`)

```jsonc
{
  "id": "paulus-1-missionsreise",
  "title": { "de": "Erste Missionsreise des Paulus" },
  "kind": "journey",            // journey | campaign | life | episode
  "event_ids": ["..."],
  "route_id": "route-paulus-1",
  "books": ["act"]
}
```

### 6.5 Regel: Ortsvererbung (FR-04)

1. Explizit genannter Ort → `place_origin = explicit`
2. Kein Ort → erbt vom vorhergehenden Ereignis desselben Erzählstrangs → `place_origin = inherited`
3. Vererbung endet beim nächsten expliziten Ort
4. Vererbung endet am **Ende des Erzählstrangs** und am **Buchende** (angepasst, weil Perikopen nicht mehr flächendeckend erfasst werden; Bestätigung offen)
5. Kein Vorgänger → `place_origin = unknown`
6. Eine Kapitelgrenze beendet die Vererbung nicht, senkt aber `inherit_confidence`

Die Vererbung ist als **Funktion über die Daten** implementiert, nicht als eingetragener Wert.

### 6.6 Erfassungsregel für Schlüsselereignisse

Aufgenommen wird ein Ereignis, wenn mindestens eines zutrifft: eine Hauptperson wechselt den Ort · ein politisches oder militärisches Ereignis verändert Herrschaft oder Grenzen · das Ereignis ist allgemein bekannt und ortsgebunden. Reden, Gleichnisse, Genealogien und Gesetzestexte ohne geografische Bedeutung werden nicht erfasst.

---

## 7. Offene Entscheidungen

### Getroffen

| ID | Thema | Entscheidung |
|---|---|---|
| **E-01** | Bibelübersetzung (FR-40) | **Elberfelder 1905 (unrevidiert)**, Public Domain, maschinenlesbar über eBible.org (`deuelo`). Kriterium war Lizenzfreiheit. Zwei bewusst akzeptierte Folgen: die Elberfelder stammt aus der Brüderbewegung und ist damit ebenfalls protestantisch (ursprüngliche Vorgabe „keine protestantische Übersetzung" aufgegeben); sie umfasst nur 66 Bücher → E-10. Achtung: nur die **unrevidierte** Fassung ist gemeinfrei, die Revidierte Elberfelder (1985/2006) ist geschützt |
| **E-02** | Abbruchregel Ortsvererbung (FR-04) | Ursprünglich Variante B (Perikope). **Angepasst:** Ende des Erzählstrangs oder Buchende; Kapitelgrenze senkt nur die Sicherheit (Bestätigung offen) |
| **E-19** | Granularität (FR-01) | **Schlüsselereignisse**, nicht jede Erzähleinheit |
| **E-20** | Startansicht (FR-11) | **Karte mit allen Ereignissen** |
| **E-21** | Mobile first (NFR-08) | **Abnahmeregel für jedes Feature** |
| **E-10** | Deuterokanonische Bücher (FR-44) | **Hybrid:** Elberfelder 1905 + Allioli/Arndt 1914 für Tobit, Judit, 1/2 Makk, Weisheit, Sirach, Baruch, Zusätze zu Ester und Daniel |
| **E-18** | Umfang (FR-50) | **Kein Pilot – alle 73 Bücher.** Kein Overlay für Bücher ohne bestimmbaren Ort/Zeit (z. B. Hiob) |
| **E-22** | Mehrere Ereignisse an einem Ort | **Chronologisch sortierte Auswahlliste**, dann Ereignis mit Bibelvers |
| **E-25** | Herkunft bibleland-Daten | Von Claude Code erzeugt → Eigenerstellung, frei verwendbar, aber **ungeprüft**; Koordinaten gegen OpenBible abgleichen |
| **E-26** | Wissensnetz | **Verschoben** (nicht im ersten Release). Annahme: Personendaten werden trotzdem übernommen |
| **E-27** | Domain und Hosting | **biblego.info** wird übernommen, bibleland entfernt; **IONOS Deploy Now** mit demselben Workflow |
| **E-28** | Inhaltserstellung | **Claude Code allein** für den Erstbestand; Qualität über Regeln und Prüfungen (FR-55); später Erfassung ohne Code |
| **E-29** | Stil | **Klassischer Bibelatlas**, kein dunkler Modus |
| **E-30** | Bibeltext | **Schlüsselvers als Text plus Angabe der ganzen Erzählspanne**, kein Volltext zum Aufklappen. Folge: Allioli/Arndt nur für einige Dutzend Schlüsselverse nötig |
| **E-31** | Recht | Impressum ja, kein Cookie-Banner, Statistik ja (cookielos) |
| **E-32** | Sprache | **Vorerst nur Deutsch** |
| **E-33** | Ereignissymbole | **Bestätigt** |
| **E-34** | Urgeschichte | **Symbolisch ab ca. 2200 v. Chr.** vor Abraham, in der UI als „symbolisch“ gekennzeichnet; keine traditionellen Zahlen |
| **E-37** | Suche | **Nicht im ersten Release** |
| **E-35** | Offline | **PWA im ersten Release**, Komplett-Download später |
| **E-36** | Statistik | **IONOS Besucherstatistik**; zu prüfen: keine Cookies, kein Skript |
| **E-23** | Buchauswahl | Zeitspanne des Buchs sichtbar, Ereignisse chronologisch auf der Karte (Umsetzungsvorschlag FR-25) |
| **E-03** | Kanon-Umfang (FR-06) | **Katholisch, 73 Bücher** |
| **E-07** | Filtersemantik (FR-20) | **Annahme bestätigt (implizit): Einschluss** – ausgewählte Bücher werden angezeigt. Bei Widerspruch bitte melden |
| **E-04** | Datierung (FR-03) | **Immer Spanne; katholische Chronologie.** Ankerpunkte aus der Weihnachtsverkündigung des Martyrologium Romanum (aktuelle Fassung): Urgeschichte undatierbar, Abraham 21. Jh. v. Chr., Auszug 13. Jh. v. Chr., David um 1000 v. Chr. Dazwischen Spannen der katholischen Bibelwissenschaft mit Einzelbeleg (Annahme) |
| **E-08** | Zielgruppe (§2) | **Christen, die die Bibel gelesen haben** und Ereignisse geografisch sehen wollen |
| **E-14** | Grenzen-Overlay im MVP | **Ja, Pflicht.** FR-30 bis FR-33 sind MVP |
| **E-15** | Basiskarte (FR-17) | **Heutige Länder und Grenzen aus Eurostat GISCO** (aktuellster Jahrgang); alle Beschriftungen deutsch, ausschließlich lateinische Schrift |
| **E-13** | Strittige heutige Grenzen | **Darstellung der EU-Kommission** (folgt aus GISCO) |
| **E-16/17** | Datenlizenzen (NFR-07) | **Kostenlos und rechtmäßig nutzbar.** Erlaubt: PD, CC0, CC BY, CC BY-SA, ODbL, OFL, MIT/BSD, NC. Annahme: Seite bleibt dauerhaft nicht-kommerziell (keine Werbung, keine Bezahlfunktion) |

### Offen

| ID | Thema | Blockiert | Optionen |
|---|---|---|---|
| **E-24** | Annahmen zur Bestätigung | – | Bücher ohne Overlay: Hiob, Ps, Spr, Koh, Hld, Weish, Sir, Klgl · Veröffentlichung erst mit allen 73 Büchern · Briefe: Abfassungsort + Empfänger + erwähnte Reisen · Liste am Ort folgt aktivem Buchfilter · keine Verwaltungsgrenzen unterhalb der Staatsebene · Ereignissymbole wie im Mock-up |
| **E-05** | Grenzdatenquelle (FR-30) – **jetzt kritischer Pfad**, Abdeckung für Pilotbücher unklar | FR-31, FR-32, MVP | Cliopatria (CC BY-SA, empfohlen) · historical-basemaps (GPL-3.0) · OpenHistoricalMap · Euratlas (kommerziell) |
| **E-09** | Weitere Sprachen (NFR-05) | Datenmodell | nur Deutsch · + Englisch · + nicht-lateinische Schriften |

---

## 8. Out of Scope

Siehe Issue DOC-01. Entwurf – nicht im Scope:

- Nutzerkonten, Login, serverseitige Lesezeichen
- Kommentare, Foren, nutzergenerierte Inhalte in der Anwendung
- Bibelkommentare, Predigten, Andachten
- Vollständige Volltextsuche über den gesamten Bibeltext
- Archäologische Fundkarten, Ausgrabungsdaten
- 3D-Rekonstruktionen
- Audio, Video, Vorlesefunktion
- Native Apps für iOS/Android
- Harmonisierung widersprüchlicher Datierungen zu einer „richtigen" Chronologie
- Übersetzungsvergleich als eigenes Werkzeug
- Außerbiblische Geschichte

---

## 9. Umfang des ersten Release

**Entschieden:** Kein Pilot. Das erste öffentliche Release umfasst **alle 73 Bücher** mit Schlüsselereignissen, Erzählsträngen, Aufenthalten und – wo bestimmbar – Grenzen-Overlay.

Funktionsumfang: FR-01 bis FR-09, FR-10 bis FR-13, FR-17, FR-20 bis FR-22, FR-25, FR-30 bis FR-34, FR-40, FR-42 bis FR-44, FR-50, NFR-01, NFR-07, NFR-08.

**Interne Reihenfolge (Empfehlung, keine Veröffentlichung in Teilen):** Funktionen zuerst an einem Buch mit vielen Grenzänderungen fertig bauen (Könige), dann die Daten für alle übrigen Bücher erfassen. So werden Schema-Fehler entdeckt, bevor 73 Bücher erfasst sind.

---

## 10. Risiken

| Risiko | Wirkung | Gegenmaßnahme |
|---|---|---|
| Deuterokanonische Bücher ohne Textquelle (E-10) | 7 Bücher + Zusätze ohne Volltext, darunter die für die Karte besonders ergiebigen Makkabäerbücher | FR-43 als regulärer Anzeigemodus; Allioli-Aufbereitung parallel |
| Falsche Elberfelder-Fassung bezogen (revidiert statt 1905) | Urheberrechtsverstoß | Fassung bei der Beschaffung verifizieren (FR-40) |
| Gemischte Übersetzungen, abweichende Verszählung | Falsche Stellenauflösung bei den Psalmen | Zählungstabelle masoretisch ↔ Vulgata (FR-41, FR-44) |
| Wiederholung der bibleland-Probleme | Neubau wird erneut unwartbar | NFR-09, NFR-08, Umfang nur über Issues |
| Umfang ganze Bibel inkl. Overlay ohne Pilot | Hoher Erfassungsaufwand (Ereignisse, Orte für deuterokanonische Bücher, Dutzende Kartenstände, Allioli-Aufbereitung); Release-Termin schwer planbar | Kartenstände wiederverwenden (FR-34); interne Reihenfolge; Aufwand nach den ersten Büchern neu schätzen |
| Grenzdaten für die Antike lückenhaft – **jetzt MVP-kritisch** | Römische Provinzen (Apg) und kanaanäische Stadtstaaten (Gen) fehlen voraussichtlich in Cliopatria; MVP-Aufwand unklar | Abdeckungsprüfung vor Terminzusage; Eigenzeichnung als `schematic` |
| Spätere Kommerzialisierung (Werbung, Bezahlfunktion) | GISCO-Grenzen (nur nicht-kommerziell) müssten ersetzt werden | Feld `commercial_use` je Quelle; vor jeder Monetarisierung Quellen prüfen |
| Ortsdaten nur für protestantischen Kanon (OpenBible) | Orte der deuterokanonischen Bücher fehlen | Eigenerfassung, v. a. 1/2 Makkabäer |
| Zwei Grenzsysteme gleichzeitig auf dem Handy | Karte unlesbar | Gestaltungshierarchie und Umschalter (FR-17, FR-32) |
| Datenerfassung unterschätzt | Projekt bleibt bei zwei Büchern stehen | Beitrags-Workflow früh aufsetzen (FR-52) |
| Scheingenauigkeit bei Orten und Daten | Inhaltlich falsche Aussage | Unsicherheit ist Pflichtfeld, nicht optional (FR-02, FR-03, FR-14) |
| Performance bei mehreren Tausend Markern | „Mobile first" verfehlt | Performance-Budget in CI messen (NFR-01) |

---

## Änderungshistorie

| Version | Datum | Änderung |
|---|---|---|
| 0.1 | 2026-12-08 | Erstentwurf aus der ersten Anforderungsrunde; 45 Backlog-Items abgeleitet |
| 0.2 | 2026-12-08 | Entscheidungen E-01 (Elberfelder 1905), E-02 (Variante B), E-03 (katholisch 73) eingearbeitet; FR-44 neu als Blocker; Ereignis-Schema um `pericope_id` und `inherit_confidence` erweitert; 46 Backlog-Items |
| 0.15 | 2026-12-08 | Framework entschieden: Vue 3 (ADR 0001 angenommen) |
| 0.14 | 2026-12-08 | Verweis auf ADR 0001 (Grundarchitektur); Spikes S-01 (#63) und S-02 (#64) |
| 0.13 | 2026-12-08 | Urgeschichte symbolisch ab 2200 v. Chr. (`precision: symbolic`); Suche später |
| 0.12 | 2026-12-08 | Offline als PWA im ersten Release; Gestaltung, Recht, Sprache und Symbole bestätigt |
| 0.11 | 2026-12-08 | Bibeltext: nur Schlüsselvers plus Angabe der Erzählspanne (Allioli-Aufwand sinkt); Statistik über IONOS Besucherstatistik |
| 0.10 | 2026-12-08 | Inhaltserstellung durch Claude Code mit Qualitätsregeln (#59); klassischer Atlas-Stil (#60); Impressum/Datenschutz/keine Drittanbieter (#61); Statistik (#62); Schlüsselvers plus Spanne; nur Deutsch; Symbole bestätigt; Reihenfolge-Standard chronologisch korrigiert |
| 0.9 | 2026-12-08 | Personendaten und deutsche Pfade bestätigt; Datenmodell v0.1 als JSON Schema (PR #58) ist maßgeblich |
| 0.8 | 2026-12-08 | Hosting entschieden (IONOS Deploy Now, Workflow und `.htaccess` aus bibleland); Wissensnetz verschoben; bibleland-Daten als ungeprüfte Eigenerstellung; deutsche URL-Pfade |
| 0.7 | 2026-12-08 | BibleGo als Nachfolger von bibleland; FR-54 Datenübernahme (#56), NFR-09 Wartbarkeit (#57) |
| 0.6 | 2026-12-08 | Kein Pilot, alle 73 Bücher; Hybrid-Übersetzung entschieden; neu FR-09 Aufenthalte (#52), FR-25 Buchansicht (#53), FR-34 Kartenstände (#54), FR-18 Ereignissymbole (#55); Mehrfach-Ereignisse am Ort chronologisch; Mock-up abgelegt |
| 0.5 | 2026-12-08 | Mobile first als Abnahmeregel (NFR-08, #50); Erzählstränge (FR-08, #51); Startansicht; Granularität Schlüsselereignisse; Routen ins MVP; Königszeit als Overlay-Schwerpunkt; FR-04 an Erzählstränge angepasst; Pilotumfang zur Entscheidung |
| 0.4 | 2026-12-08 | Lizenzpolitik festgelegt (kostenlos und rechtmäßig, NC zulässig); Basiskarte Eurostat GISCO, EU-Sicht auf Grenzen; Chronologie katholisch statt orthodox |
| 0.3 | 2026-12-08 | Zielgruppe festgelegt; Datierung = Spanne, orthodoxe Chronologie; Grenzen-Overlay ins MVP; FR-17 Basiskarte (deutsch, lateinisch) neu (#48); NFR-07 Lizenzpolitik neu (#49); neue offene Punkte E-12, E-13, E-16 |
