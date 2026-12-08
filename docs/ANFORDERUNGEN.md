# BibleGo – Anforderungsdokument

| | |
|---|---|
| **Version** | 0.4 (Entwurf) |
| **Datum** | 2026-12-08 |
| **Repository** | https://github.com/prostian/biblego |
| **Stakeholder / Product Owner** | Markus |
| **Status** | Zielgruppe, Datierung, Overlay-Umfang, Basiskarte und Lizenzgrundsatz festgelegt. Offen: E-10, E-11, E-05/Abdeckung Overlay (siehe §7). |

---

## 1. Projektziel

Eine Website, die eine Weltkarte zeigt und darauf markiert, **wo laut biblischer Erzählung welches Ereignis stattgefunden hat**. Ergänzt um eine Timeline, einen Filter nach biblischen Büchern, die Anzeige der zugehörigen Bibelstellen und ein Overlay der damaligen politischen Grenzen.

**Leitprinzipien aus der Stakeholder-Vorgabe:**

1. **Mobile first** – nicht „responsiv auch auf dem Handy", sondern vom Handy aus entworfen.
2. **„Laut Erzählung"** – die Website gibt wieder, was der Text sagt, und markiert, wo das historisch unsicher oder umstritten ist. Sie entscheidet keine Streitfragen stillschweigend.
3. **Freie Daten** – alle verwendeten Daten (Bibeltext, Karte, Orte, Grenzen) sind frei verwendbar; nichts Kommerzielles, nichts mit Nutzungsbeschränkung (NFR-07).
4. **Lesbar auf Deutsch** – alle Kartenbeschriftungen deutsch und in lateinischer Schrift (FR-17).

---

## 2. Zielgruppe und Nutzungskontext

**Entschieden (2026-12-08):** Primäre Zielgruppe sind **Christen, die die Bibel gelesen haben** und die Ereignisse geografisch sehen möchten.

Folgen für die Anforderungen:
- Die Nutzer kennen die Erzählungen. Die Seite muss sie nicht nacherzählen, sondern **verorten**: wo, wann, unter welcher Herrschaft
- Einstieg über bekannte Erzählungen und Bibelstellen ist wichtiger als ein geführter Rundgang (FR-16 Suche gewinnt an Gewicht)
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

Datenhaltung statisch, keine Serverlogik (siehe NFR-06).

---

## 4. Funktionale Anforderungen

### 4.1 Datenmodell und Datenbasis

| ID | Anforderung | MVP |
|---|---|---|
| FR-01 | Ereignis-Entität definieren (Schema als einzige Wahrheitsquelle) | ja |
| FR-02 | Ort-Entität mit Alias- und Unsicherheitsmodell (mehrere Koordinaten-Kandidaten je Ort) | ja |
| FR-03 | Datierungsmodell — **entschieden: immer Spanne, katholische Chronologie** (Ankerpunkte Martyrologium Romanum) | ja |
| FR-04 | Ortsvererbung für Erzählungen ohne Ortsangabe — **entschieden: Variante B** (Perikope + Buchende) | ja |
| FR-05 | Quellen- und Belegmodell | – |
| FR-06 | Kanon-Umfang und Buchregister — **entschieden: katholisch, 73 Bücher** | ja |
| FR-07 | Reiserouten als Geometrie | – |

### 4.2 Interaktive Karte

| ID | Anforderung | MVP |
|---|---|---|
| FR-10 | Kartenstack und Kartengrundlage festlegen | ja |
| FR-11 | Mobile-first Grundlayout (Karte vollflächig, Bottom Sheet dreistufig) | ja |
| FR-12 | Marker, Clustering und Darstellung bei vielen Ereignissen | ja |
| FR-13 | Ereignis-Detailansicht | ja |
| FR-14 | Unsicherheit visuell kennzeichnen | – |
| FR-15 | Deep-Links und URL-State | – |
| FR-16 | Suche nach Ort, Ereignis und Bibelstelle | – |
| FR-17 | Basiskarte: heutige Länder und Grenzen nach **Eurostat GISCO**, deutsche Namen, lateinische Schrift, gut lesbar | ja |

### 4.3 Timeline und Buchfilter

| ID | Anforderung | MVP |
|---|---|---|
| FR-20 | Buchfilter mit Mehrfachauswahl | ja |
| FR-21 | Timeline-Komponente (mobile-first) | ja |
| FR-22 | Synchronisation Karte ↔ Timeline | ja |
| FR-23 | Umschalten Erzählreihenfolge / absolute Chronologie | – |
| FR-24 | Ereignisliste als Alternative zur Karte | – |

### 4.4 Historisches Grenzen-Overlay

| ID | Anforderung | MVP |
|---|---|---|
| FR-30 | Datenquelle für historische Grenzen evaluieren (**kritischer Pfad**) | ja |
| FR-31 | Zeitscheiben-Modell für politische Einheiten, deutsche Namen Pflicht | ja |
| FR-32 | Overlay-Rendering, Legende und Transparenz | ja |
| FR-33 | Overlay an Erzählung und Timeline koppeln | ja |

### 4.5 Bibeltext

| ID | Anforderung | MVP |
|---|---|---|
| FR-40 | Bibelübersetzung und Lizenz — **entschieden: Elberfelder 1905 (unrevidiert), gemeinfrei** | ja |
| FR-41 | Bibeltext-Datenhaltung und Import | – |
| FR-42 | Bibelstelle in der Detailansicht anzeigen | ja |
| FR-43 | Fallback: Referenz mit externem Link | ja |
| FR-44 | **ENTSCHEIDUNG: Textquelle für die deuterokanonischen Bücher** (Blocker) | ja |

### 4.6 Datenerfassung und Qualitätssicherung

| ID | Anforderung | MVP |
|---|---|---|
| FR-50 | Pilot-Datensatz erfassen (1. Mose + Apostelgeschichte) | ja |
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
| NFR-04 | Schlechte Verbindung | Geladene Daten bleiben nutzbar; keine weiße Seite bei fehlenden Tiles |
| NFR-05 | Mehrsprachigkeit | Datenmodell i18n-fähig von Anfang an; UI Deutsch zuerst |
| NFR-06 | Hosting | Statisch über CDN, kein Backend; Deploy bei Push auf `main` |
| NFR-07 | Lizenzpolitik | Alle Daten kostenlos und rechtmäßig nutzbar; NC zulässig, solange die Seite nicht-kommerziell bleibt; nichts Kostenpflichtiges; Quellenseite in der App; CI prüft Lizenz je Datei |

---

## 6. Datenmodell-Skizze

### 6.1 Ereignis (`event`)

```jsonc
{
  "id": "gen-12-abram-zieht-nach-kanaan",
  "title":   { "de": "Abram zieht nach Kanaan" },
  "summary": { "de": "Abram verlässt Haran und zieht nach Kanaan." },
  "refs": [{ "book": "gen", "chapter": 12, "verse_from": 1, "verse_to": 9 }],
  "book": "gen",
  "narrative_order": 120,
  "pericope_id": "gen-12-01-09-berufung-abrams",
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

### 6.4 Regel: Ortsvererbung (FR-04)

**Entschieden: Variante B** – Abbruch an Perikopengrenze und Buchende, *nicht* am Kapitelende.

1. Explizit genannter Ort → `place_origin = explicit`
2. Kein Ort → erbt vom vorhergehenden Ereignis in `narrative_order` → `place_origin = inherited`
3. Vererbung endet beim nächsten expliziten Ort
4. Vererbung endet an **Perikopengrenze** und **Buchende**
5. Kein Vorgänger innerhalb derselben Perikope → `place_origin = unknown`
6. Eine Kapitelgrenze beendet die Vererbung **nicht**, senkt aber `inherit_confidence` um eine Stufe

Begründung für den Abbruch an der Perikope statt am Kapitel: Kapitel- und Verseinteilungen sind mittelalterliche Hinzufügungen und folgen nicht dem Erzählfluss. Durchgehende Erzählungen über Kapitelgrenzen – Josefsgeschichte (Gen 39–41), Passionserzählung, Seereise nach Rom (Apg 27–28) – wären sonst fälschlich als „Ort unbekannt" abgebrochen.

Die Vererbung ist als **Funktion über die Daten** zu implementieren, nicht als manuell eingetragener Wert – sonst ist sie bei Datenkorrekturen inkonsistent.

> **Folge:** Das Ereignis braucht ein Pflichtfeld `pericope_id`. Perikopen sind Erzählabschnitte und **nicht** aus Kapitel/Vers ableitbar – die Einteilung ist eine eigene Datenquelle (offen, E-11).

---

## 7. Offene Entscheidungen

### Getroffen

| ID | Thema | Entscheidung |
|---|---|---|
| **E-01** | Bibelübersetzung (FR-40) | **Elberfelder 1905 (unrevidiert)**, Public Domain, maschinenlesbar über eBible.org (`deuelo`). Kriterium war Lizenzfreiheit. Zwei bewusst akzeptierte Folgen: die Elberfelder stammt aus der Brüderbewegung und ist damit ebenfalls protestantisch (ursprüngliche Vorgabe „keine protestantische Übersetzung" aufgegeben); sie umfasst nur 66 Bücher → E-10. Achtung: nur die **unrevidierte** Fassung ist gemeinfrei, die Revidierte Elberfelder (1985/2006) ist geschützt |
| **E-02** | Abbruchregel Ortsvererbung (FR-04) | **Variante B**: Perikopengrenze + Buchende; Kapitelgrenze senkt nur die Sicherheit |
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
| **E-10** | **Textquelle deuterokanonische Bücher** (FR-44) – neuer Blocker aus E-01 + E-03: 73 Bücher beschlossen, Übersetzung deckt 66 ab | FR-41, FR-42, MVP | (A) Hybrid Elberfelder 1905 + Allioli/Arndt 1914 · (B) durchgehend Allioli/Arndt · (C) MVP: nur Referenz + Link (FR-43), Empfehlung · (D) Luther-Apokryphen |
| **E-11** | Quelle der Perikopen-Einteilung (FR-04) | FR-50 | etablierte freie Gliederung übernehmen · eigene Einteilung im Pilotdatensatz |
| **E-05** | Grenzdatenquelle (FR-30) – **jetzt kritischer Pfad**, Abdeckung für Pilotbücher unklar | FR-31, FR-32, MVP | Cliopatria (CC BY-SA, empfohlen) · historical-basemaps (GPL-3.0) · OpenHistoricalMap · Euratlas (kommerziell) |
| **E-06** | Pilotumfang (FR-50) | – | 1. Mose + Apostelgeschichte (Vorschlag) oder andere Bücher |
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

## 9. MVP-Abgrenzung

**Ziel des MVP:** ein belastbarer Durchstich über zwei Bücher (1. Mose, Apostelgeschichte), der jede Mechanik des Datenmodells **einschließlich Grenzen-Overlay** mindestens einmal durchläuft.

Enthalten: FR-01 bis FR-04, FR-06, FR-10 bis FR-13, FR-17, FR-20 bis FR-22, **FR-30 bis FR-33**, FR-40, FR-42, FR-43, FR-44, FR-50, NFR-01, NFR-07.

**Reihenfolge-Empfehlung:** Zuerst die Abdeckungsprüfung der Grenzdaten für beide Pilotbücher (FR-30). Erst wenn klar ist, wie viel selbst gezeichnet werden muss, ist der MVP-Aufwand schätzbar.

---

## 10. Risiken

| Risiko | Wirkung | Gegenmaßnahme |
|---|---|---|
| Deuterokanonische Bücher ohne Textquelle (E-10) | 7 Bücher + Zusätze ohne Volltext, darunter die für die Karte besonders ergiebigen Makkabäerbücher | FR-43 als regulärer Anzeigemodus; Allioli-Aufbereitung parallel |
| Falsche Elberfelder-Fassung bezogen (revidiert statt 1905) | Urheberrechtsverstoß | Fassung bei der Beschaffung verifizieren (FR-40) |
| Gemischte Übersetzungen, abweichende Verszählung | Falsche Stellenauflösung bei den Psalmen | Zählungstabelle masoretisch ↔ Vulgata (FR-41, FR-44) |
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
| 0.4 | 2026-12-08 | Lizenzpolitik festgelegt (kostenlos und rechtmäßig, NC zulässig); Basiskarte Eurostat GISCO, EU-Sicht auf Grenzen; Chronologie katholisch statt orthodox |
| 0.3 | 2026-12-08 | Zielgruppe festgelegt; Datierung = Spanne, orthodoxe Chronologie; Grenzen-Overlay ins MVP; FR-17 Basiskarte (deutsch, lateinisch) neu (#48); NFR-07 Lizenzpolitik neu (#49); neue offene Punkte E-12, E-13, E-16 |
