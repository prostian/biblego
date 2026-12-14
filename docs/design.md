# Gestaltungsleitfaden

Stil: **klassischer Bibelatlas**, kein dunkler Modus (NFR-10). **Lesbarkeit geht vor Anmutung:** Text ≥ 4,5 : 1, Grafik ≥ 3 : 1 (WCAG 2.2 AA, NFR-02). Atlas-Schmuck nur, wenn er am Handy keinen Platz kostet.

- **Abnahme:** Der Stakeholder hat am 11.12.2026 die Referenz-Screenshots am Muster abgenommen (#60): Variante A (Literata, kein Gradnetz, dezente Schummerung) mit dem wärmeren Papierton aus Variante B. Auf der echten Karte hat er die Referenz-Screenshots am 12.12.2026 abgenommen (#48).
- **Referenz-Screenshot (360 px):** [ganze Seite](https://raw.githubusercontent.com/prostian/biblego/screenshots/60/muster-final.png), [erster Bildschirm 360 × 640 px](https://raw.githubusercontent.com/prostian/biblego/screenshots/60/muster-final-360x640.png)
- **Werte:** `src/ui/gestaltung.css` (CSS-Variablen), eingebunden in `src/app/main.ts`. Oberflächen nutzen nur diese Variablen, keine eigenen Farbwerte.
- **Muster:** `docs/mockups/gestaltung-muster.html`, aufrufbar mit `npm run dev` unter `/docs/mockups/gestaltung-muster.html`. Die Musterkarte ist ein statisches SVG; Lage, Grenzen und Relief sind schematisch.

## Farben

| Rolle | Variable | Wert |
|---|---|---|
| Land (Papier) | `--paper` | `#efe3c8` |
| Seitenhintergrund, Bereich unten, Schaltflächen | `--panel` | `#f8f1e1` |
| Wasser | `--water` | `#b9d3cf` |
| Küste, Flüsse | `--coast` | `#527f7a` |
| Gewässernamen | `--water-ink` | `#2d5b5c` |
| Text, Ortsnamen | `--ink` | `#2a2621` |
| Nebentext, Rahmen | `--ink-muted` | `#5c5449` |
| Marker | `--marker` | `#a03a28` |
| Cluster, Abzeichen | `--cluster` | `#6e2c1c` |
| Route | `--route` | `#7a3b12` |
| Heutige Grenze | `--border-today` | `#6f6a62` |
| Overlay Rot | `--unit-red` | `#8c3127` |
| Overlay Violett | `--unit-violet` | `#584084` |
| Overlay Ocker | `--unit-ochre` | `#7b440e` |
| Overlay Grün | `--unit-green` | `#385a22` |

## Schriften

| Zweck | Schrift |
|---|---|
| Kartenbeschriftung, Überschriften, Bibeltext | Literata (`--font-serif`) |
| Bedienung, Nebentext, Zahlen | Systemschrift (`--font-ui`: `system-ui`), kein Download |

- **Lizenz und Herkunft:** SIL OFL 1.1, ohne reservierten Schriftnamen, selbst gehostet unter `public/schriften/` mit Lizenztext; eingetragen in `data/sources.json` (`literata`).
- **Zeichenumfang:** nur lateinischer Teilsatz (Latin-1, dazu u. a. „ “ – —). Er deckt alle deutschen Namen in `data/` ab.
- **Schnitte und Dateigröße:** Der Browser lädt einen Schnitt erst, wenn Text ihn braucht. Die Startseite lädt 400 und 400 kursiv für die Kartenbeschriftung, 600 erst mit geöffnetem Bereich unten.

  | Schnitt | Datei | Größe |
  |---|---|---|
  | 400 | `literata-latin-400-normal.woff2` | 20 420 Byte |
  | 400 kursiv | `literata-latin-400-italic.woff2` | 21 148 Byte |
  | 600 | `literata-latin-600-normal.woff2` | 21 860 Byte |
  | **Summe** | | **63 428 Byte (62 KB)** |

- **Karte:** MapLibre 6 zeichnet die Beschriftung selbst aus diesen Literata-Dateien (`font-faces` im Kartenstil, geprüft in #15). Eigene Glyphen-Dateien sind nicht nötig.

**Größen:**

| Element | Größe |
|---|---|
| Ortsname | 13 px (`--label-size`); Hauptort 14 px, 600 |
| Gewässer | 13 px kursiv; Meer 15 px, gesperrt 0,12 em |
| Name einer historischen Einheit | 12 px, 600, Versalien, Sperrung 0,16 em |
| Heutiges Land | 12 px, Normalschnitt, `--ink-muted` |
| Überschrift im Bereich unten | 22 px, 600 |
| Bibeltext | 17 px, Zeilenhöhe 1,5 |
| Bedienung | 15–16 px; Nebentext 14 px |
| Mindestgröße | 12 px, auch für Zahlen in Markern |

Text außerhalb der Karte folgt der Schriftgröße des Systems: Die Seite setzt `100 %` statt fester Pixel. Die Werte oben gelten für die Standardgröße 16 px. Keine Silbentrennung. Ein langes Wort bricht nur um, wenn es nicht in die Zeile passt (`overflow-wrap: break-word`), damit auch bei 200 % nichts über den Rand läuft.

Beschriftungen auf der Karte haben einen **Halo** von 3 px in der Farbe des Untergrunds (Papier, Wasser oder Fläche).

## Abstände

- Raster 4 px: `--space-1` 4 px, `--space-2` 8 px, `--space-3` 12 px, `--space-4` 16 px, `--space-6` 24 px
- Seitenrand für Text 16 px (`--space-4`); die Karte reicht bis an den Rand
- Touch-Ziele mindestens `--touch` 44 px (NFR-08), auch bei kleineren Markern
- Ecken `--radius` 4 px; Schaltflächen schlicht: 1 px Rahmen in `--ink-muted`, Hintergrund `--panel`

## Bereich unten (Bottom Sheet)

Die Karte füllt den ganzen Bildschirm, der Bereich unten liegt darüber (FR-11, `src/ui/BottomSheet.vue`).

- **Drei Stufen:** nur Kopfleiste, halb (Inhalt 55 % der Bildschirmhöhe; so passen Titel, Schlüsselvers und Erzählspanne jedes Ereignisses bei 360 × 640 ohne Scrollen, #18), voll (bis 24 px unter den oberen Rand). Antippen der Griffleiste schaltet weiter, Wischen rastet auf der nächsten Stufe ein. Die Startansicht zeigt nur die Kopfleiste; der Kartenausschnitt richtet sich nach der Fläche darüber, Israel und das östliche Mittelmeer stehen dort in der Mitte.
- **Kopfleiste:** Griffleiste (44 px hoch, Strich 36 × 4 px in `--ink-muted`) und 8 px darunter die Namensnennung der Karte.
- **Breite Bildschirme** (ab 40 rem, also auch Querformat am Handy): Das Sheet sitzt links, höchstens 24 rem und die halbe Breite. Ganz geöffnet ist es die Seitenleiste, daneben bleibt die Karte bedienbar.
- **Aussehen:** Hintergrund `--panel`, Ecken oben `--radius`, leichter Schatten nach oben. Die Safe Areas sind Innenabstand.
- **Inhalt beim Start:** die Legende mit Ereignissymbolen, Lage des Orts und den Quellen der Karte. Antippen eines Orts mit einem Ereignis zeigt dessen Detail, mit mehreren die Auswahlliste (beide unten).

## Namensnennung der Karte

- **Eine Zeile** in der Kopfleiste des Sheets, also neben der Karte statt über ihr: 14 px, `--ink-muted`, verlinkt. Was nicht in die Zeile passt, endet mit „…“.
- **Info-Schaltfläche „Legende“** (44 px) rechts daneben öffnet die Legende, mindestens auf halber Höhe, auch aus einer offenen Liste oder einem Detail; das ist ein eigener Schritt (`/legende`, #20). Ein zweiter Tipp schließt sie wie die Zurück-Taste und zeigt die Ansicht davor in derselben Sheet-Stufe. Bei offener Legende ist das Symbol eine gefüllte Scheibe statt eines Rings (#120). An ihrem Ende steht der volle Wortlaut der Quellen, je Quelle ein Link mit 44 px Höhe (#19).
- **Wortlaut und Links** aus `data/sources.json` (`mapCredits` in `src/map/stil.ts`). OpenStreetMap steht vorn, damit es auch bei 200 % Schriftgröße lesbar bleibt.
- **Grundlage:** [Attribution Guidelines der OSMF](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines): ohne Antippen sichtbar, neben der Karte erlaubt, Link zur Lizenz.

## Marker

| Element | Stil |
|---|---|
| Ereignis | Tropfen 20 × 28 px in `--marker`, weißer Rand 1,5 px, weißes Symbol der Kategorie |
| Mehrere Ereignisse an einem Ort | Tropfen mit Abzeichen oben rechts am Kopf: Kreis 18 px in `--cluster`, weißer Rand 1,5 px, Zahl weiß 12 px fett. Zweistellige Zahlen machen es nach rechts breiter, weg vom Symbol. Haben alle Ereignisse dieselbe Kategorie, steht deren Symbol im Kopf, sonst ein weißer Punkt 7 px. Das Abzeichen verdeckt das Symbol nicht (`markerbild.test.ts`). |
| Gruppe naher Orte | Kreis 30 px in `--cluster`, weißer Rand 2 px, Zahl weiß 13 px fett; die Zahl zählt die Ereignisse aller Orte der Gruppe |
| Ort ohne Ereignis | Punkt 6,4 px in `--ink`, Rand in `--paper` |

- **Ein Marker je Ort.** Orte mit denselben Koordinaten (Sichem und Sychar, Goschen und Ramses, Pnuel und Mahanajim) teilen sich einen Marker; die Liste nennt beide.
- **Gruppen** bilden Orte, die auf dem Bildschirm näher als 25 px beieinanderliegen. Antippen zoomt so weit, dass alle Orte der Gruppe über dem Sheet stehen, mit 44 px Rand.
- **Gewählter Ort:** Solange seine Liste oder ein Ereignis an ihm offen ist, steht sein Marker einzeln über allen Gruppen; die Gruppe darunter zählt ihn weiter mit. Sonst läge er nach dem Schwenken oft in einer Gruppe (Jerusalem bei Stufe 5,5 in einer mit 152 Ereignissen), getrennt erst ab etwa Stufe 10.
- **Treffer:** Ein Tippen trifft den Marker im Umkreis von 44 px; liegt ein Marker direkt unter dem Finger, gewinnt dieser.

### Lage des Orts (FR-14, #19)

Die Form zeigt, wie sicher die Lage ist, nicht die Farbe: Alle Marker sind rot.

| Lage | Marker |
|---|---|
| gesichert | gefüllter Tropfen wie oben |
| wahrscheinlich | hohler Tropfen: Füllung `--panel`, Rand 1,5 px und Symbol in `--marker` |
| umstritten | hohler Tropfen, dazu der Unschärfe-Radius: weicher Kreis 22 px um die Spitze in `--marker`, Deckkraft 45 % zur Mitte, nach außen auslaufend (MapLibre `circle-blur`) |
| unbekannt | kein Marker; das Ereignis bleibt in den Daten (Detailpaket) und kommt mit Buch- und Strangansicht (#53, #51) |

- **Mehrere Orte an einer Stelle:** Der Marker zeigt die unsicherste Lage.
- **Gruppen** zeigen keine Lage; sie zählen nur.
- **Geerbter Ort** (gestrichelter Rand) folgt mit #11, **andere mögliche Lagen** eines umstrittenen Orts mit #114.
- **Legende:** `src/features/karte/KartenLegende.vue` zeigt die drei Marker in Originalgröße unter „Lage des Orts“, dazu „Lage unbekannt: kein Marker“.

## Auswahlliste eines Orts

Antippen eines Orts mit mehreren Ereignissen öffnet seine Liste im Sheet, mindestens auf halber Höhe (FR-12, `src/features/karte/OrtsListe.vue`).

- **Kopf:** Ortsname als Überschrift, darunter die Zahl der Ereignisse in 14 px `--ink-muted`; rechts „Liste schließen“ (×, 44 px), klappt das Sheet ein wie die Zurück-Taste (#20).
- **Eintrag:** Marker mit Kategoriesymbol, Titel, darunter „Bibelstelle · Zeitspanne“ in 14 px `--ink-muted`. Der ganze Eintrag ist die Schaltfläche zur Detailansicht; zurück öffnet die Liste bei diesem Eintrag.
- **Reihenfolge:** chronologisch, bei gleicher Spanne in Erzählreihenfolge. Ein nicht datierbares Ereignis steht hinter dem datierten, das ihm in der Erzählung vorausgeht.
- **Viele Ereignisse:** Ab 20 Einträgen Abschnitte je Buch mit dem Buchnamen als Überschrift. Darüber Sprungmarken mit den Buchkürzeln; die Leiste bleibt beim Scrollen oben stehen und lässt sich waagrecht wischen.

## Detailansicht eines Ereignisses

Antippen eines Eintrags oder eines Orts mit einem Ereignis öffnet das Detail im Sheet, mindestens auf halber Höhe (FR-13, `src/features/detail/`).

- **Kopf:** Titel als Überschrift (22 px). Liegen am Ort mehrere Ereignisse, steht links „Zurück zur Liste“ (←, 44 px), sonst rechts „Schließen“ (×, 44 px), klappt das Sheet ein wie die Zurück-Taste (#20).
- **Bibeltext (FR-42):** der Schlüsselvers in Anführungszeichen, 17 px Literata, Zeilenhöhe 1,5; unter 360 px Breite 16 px, Zeilenhöhe 1,4. Darunter in 14 px `--ink-muted` die Stelle mit der Übersetzung, z. B. „Josua 6,20 (Elberfelder 1905)“, und „Die ganze Erzählung:“ mit allen Stellen der Handlung, getrennt durch „ · “. Eine Stelle bricht nicht um. Kein Aufklappen. Bei halb offenem Sheet sind Titel, Vers und Erzählspanne ohne Scrollen zu sehen, bei 360 und 320 px Breite. `detail-laengste.spec.ts` prüft das bei 320 × 640 und 360 × 640 für die jeweils 15 längsten Verse, Titel und Erzählangaben.
- **Leiste:** „Voriges Ereignis“ (‹), „Nächstes Ereignis“ (›) und „Teilen“, je mindestens 44 px. Vor/Zurück folgt der Reihenfolge des Grundpakets (chronologisch, Ereignisse mit Ort); am Anfang und Ende ist die Taste gesperrt. „Teilen“ kopiert den Link `/ereignis/<id>` und meldet „Link kopiert“ darunter.
- **Angaben:** Zusammenfassung; dann „Ort“ mit Sicherheitsstufe („Lage wahrscheinlich“), „Zeit“ mit „Grundlage:“ aus den Belegen der Datierung, „Teil von“ mit Strang und Stelle darin („Josefsgeschichte (1 von 3)“). Bezeichnungen 14 px `--ink-muted`.
- **Belege:** eingeklappt unter „Belege“ (Literata 600, 44 px hoch), gegliedert nach Lage und Datierung.
- **Karte:** Beim Öffnen und bei Vor/Zurück schwenkt sie den Ort in die Mitte der Fläche über dem Sheet und zoomt dabei mindestens auf Stufe 5,5. Weiter draußen ließe `maxBounds` Orte im Süden (Sinai, Bethlehem) unter dem Sheet. Jede Berührung der Karte bricht das Schwenken ab; bei `prefers-reduced-motion` springt die Karte. Wischen nach unten schließt das Sheet, die Karte bleibt, wo sie ist.
- **Daten:** Titel, Stelle, Zeit und Ort aus dem Grundpaket; Vers, Stellen, Zusammenfassung, Sicherheitsstufe, Strang und Belege aus dem Detailpaket des Buchs (`data/buch/<buch>.json`), geladen beim ersten Öffnen.

## Adressen und Zurück-Taste (FR-15, #20)

Die URL hält fest, was das Sheet zeigt (`src/app/router.ts`); Neuladen zeigt dieselbe Ansicht.

| Pfad | Ansicht |
|---|---|
| `/` | Startansicht, Sheet eingeklappt |
| `/ereignis/<id>` | Detail; der Link aus „Teilen“ |
| `/ort/<id>` | Auswahlliste; bei einem Ereignis gleich dessen Detail |
| `/legende` | Legende |

- **Kartenposition** hinter `#karte=Zoom/Breite/Länge`, z. B. `#karte=7/31.78/35.23` (MapLibre). Neuladen und Zurück stellen den Ausschnitt wieder her; ohne sie gilt die Startansicht.
- **Zurück** geht Schritt für Schritt: Detail, Liste, Startansicht mit eingeklapptem Sheet, erst dann verlässt es die Seite. Vor/Zurück im Detail und Wischen am Sheet sind keine Schritte. Unter einem geteilten Link liegt die Startansicht als Schritt.
- **Unbekannte ID:** Startansicht, oben über der Karte der Hinweis „Link nicht gefunden. Du siehst die Startansicht.“ (16 px, `--panel`, Rand 1 px `--ink-muted`, `--radius`, frei von der Kerbe). Er verschwindet mit der nächsten Ansicht.
- **Andere Pfade** zeigen die Startansicht ohne Hinweis, nie 404: alte bibleland-Pfade (`/person/…`, `/graph/…`, `/suche`, `/info`), `/reise/<id>` über `/erzaehlung/<id>`, bis #53 und #51 auch `/buch/…` und `/erzaehlung/…`, bis #61 die Seiten.

## Symbole

Ein Symbol je Ereigniskategorie (FR-18), selbst gezeichnet, Pfade in `src/ui/symbole.ts`. Die Bedeutung trägt die Form, nicht die Farbe: Alle Marker sind gleich rot.

- **Stil:** nur Linien, weiß, Strich 2,5 im Raster 24 × 24, runde Enden. Im Marker 14,4 px groß (Strich 1,5 px), mittig im Kopf des Tropfens.
- **Legende:** `src/ui/KategorieLegende.vue`, je Kategorie Marker mit Symbol und Name. In der App steht sie im Bereich unten (#16).

| Kategorie | Symbol |
|---|---|
| `schlacht` | gekreuzte Schwerter |
| `reise` | Pfeil |
| `gotteserscheinung` | Strahlenkranz |
| `herrschaft` | Krone |
| `verkuendigung` | aufgeschlagenes Buch |
| `geburt-tod` | Stern und Kreuz wie im Stammbaum (* geboren, † gestorben) |
| `gruendung-zerstoerung` | Tempel |

## Flächen (Overlay)

Wie im Mock-up `docs/mockups/mockup-overlay-v1.png`:

- **Fläche:** Farbe der Einheit mit 16 % Deckkraft (`--area-mix`)
- **Grenzband:** gestrichelt 1,5 px, Strich 6 px, Lücke 3 px, in der vollen Farbe der Einheit
- **Name:** Versalien, mittig, in der vollen Farbe, Halo in der Flächenfarbe
- **Palette:** Rot, Violett, Ocker, Grün. Die Zuordnung je Einheit über `style_group` und weitere Farben nach denselben Kontrastregeln folgen mit #29, ebenso Strichmuster für Farbsehschwäche.

## Linien

| Linie | Stil |
|---|---|
| Route | 2,5 px durchgezogen, `--route`, runde Enden |
| Route, Verlauf rekonstruiert | 3 px gepunktet, `--route` |
| Heutige Staatsgrenze | 1 px, `--border-today` |
| Küste | 1 px, `--coast`, nur Meer und Seen; Teiche und Becken ohne Linie |
| Fluss | 1,5 px, `--coast`, unter den Seen; Flussflächen ohne Füllung. Bis Zoom 8 große Flüsse aus Natural Earth, ab Zoom 9 aus der Basiskarte |

Kein Gradnetz.

## Beschriftung der Basiskarte

- **Nur deutsch, nur lateinische Schrift** (FR-17): Name nur aus `name:de` oder eigenen Daten, kein Ausweichen auf `name:latin`, `name:en` oder `name`. Fehlt der deutsche Name, entfällt die Beschriftung; wichtige Namen (große Stadt, Meer, Fluss) werden in den eigenen Daten nachgetragen (#121), bisher der Golf von Akaba ab Zoom 6. Steht in `name:de` ein englischer Name (OSM, z. B. „Sirwan River“; erkannt an River, Creek, Lake, Sea, Gulf), gilt der deutsche Name als fehlend. Ländernamen kommen aus Eurostat GISCO (`NAME_GERM`). Geprüft in `tests/e2e/karte-beschriftung.spec.ts`.
- **Gewässer** in Literata kursiv, `--water-ink`: Meere 15 px gesperrt, Buchten, Seen und Flüsse 13 px. Halo Wasser, bei Flüssen Halo Papier.
- **Heutige Länder** dezent in `--ink-muted` mit Halo Papier.
- **Vorrang:** Die Namen des Overlays liegen über der Basiskarte. Bei Kollision weichen die heutigen Ländernamen (FR-32).
- **Eigene Gewässernamen** (FR-17a, #103): Meere, Seen und große Flüsse benennt `data/waters.json` nach der Regel aus #111 – Elberfelder-Schreibung, wo der Name im Bibeltext steht, der gängige Name in Klammern, wo er abweicht („Salzmeer (Totes Meer)“). Je Name ein oder mehrere Punkte mit Drehung und Zoombereich, gedreht entlang Küste oder Fluss wie in der Musterkarte. Dieselben Namen aus der Basiskarte entfallen. Die eigenen Namen bleiben auch dort stehen, wo Ereignissymbole liegen, und liegen unter ihnen; andere Namen weichen ihnen.
- **Datenstand:** Flüsse und Namen von Seen liefert die Basiskarte erst ab Zoom 9, Namen von Meeren je nach Zoomstufe als Teilmeer („Levantisches Meer“).

## Relief

Zurückhaltende Schummerung: Licht aus Nordwesten (315°), multiplikativ über Land und Flächen, Deckkraft 14 % (`--relief-opacity`). Beschriftungen bleiben durch den Halo lesbar.

## Kontraste

Berechnet nach WCAG 2.2 aus den Werten in `src/ui/gestaltung.css`. Halbtransparente Flächen sind mit dem Papier verrechnet, so wie sie erscheinen.

| Art | Prüfung | Farben | Wert | Grenze |
|---|---|---|---|---|
| Text | Ortsname (Halo Papier) | `#2a2621` auf `#efe3c8` | 11,8 : 1 | ≥ 4,5 : 1 |
| Text | Fließtext im Bereich unten | `#2a2621` auf `#f8f1e1` | 13,4 : 1 | ≥ 4,5 : 1 |
| Text | Nebentext im Bereich unten | `#5c5449` auf `#f8f1e1` | 6,6 : 1 | ≥ 4,5 : 1 |
| Text | Hinweis auf der Karte (Halo Papier) | `#5c5449` auf `#efe3c8` | 5,8 : 1 | ≥ 4,5 : 1 |
| Text | Gewässername (Halo Wasser) | `#2d5b5c` auf `#b9d3cf` | 4,8 : 1 | ≥ 4,5 : 1 |
| Text | Zahl in Cluster und Abzeichen | `#ffffff` auf `#6e2c1c` | 10,3 : 1 | ≥ 4,5 : 1 |
| Grafik | Marker auf Papier | `#a03a28` auf `#efe3c8` | 5,3 : 1 | ≥ 3,0 : 1 |
| Grafik | Symbol im Marker | `#ffffff` auf `#a03a28` | 6,7 : 1 | ≥ 3,0 : 1 |
| Grafik | Marker in der Legende | `#a03a28` auf `#f8f1e1` | 6,0 : 1 | ≥ 3,0 : 1 |
| Grafik | Hohler Marker: Rand auf Papier | `#a03a28` auf `#efe3c8` | 5,3 : 1 | ≥ 3,0 : 1 |
| Grafik | Hohler Marker: Symbol auf der Füllung | `#a03a28` auf `#f8f1e1` | 6,0 : 1 | ≥ 3,0 : 1 |
| Grafik | Route auf Papier | `#7a3b12` auf `#efe3c8` | 6,7 : 1 | ≥ 3,0 : 1 |
| Grafik | Küstenlinie auf Papier | `#527f7a` auf `#efe3c8` | 3,5 : 1 | ≥ 3,0 : 1 |
| Grafik | Heutige Grenze auf Papier | `#6f6a62` auf `#efe3c8` | 4,2 : 1 | ≥ 3,0 : 1 |
| Grafik | Heutige Grenze auf Wasser | `#6f6a62` auf `#b9d3cf` | 3,4 : 1 | ≥ 3,0 : 1 |
| Grafik | Heutige Grenze in der Fläche, Rot | `#6f6a62` auf `#dfc7ae` | 3,3 : 1 | ≥ 3,0 : 1 |
| Grafik | Heutige Grenze in der Fläche, Violett, Ocker, Grün | `#6f6a62` auf `#d7c9bd`, `#dccaaa`, `#d2cdad` | 3,3 : 1 | ≥ 3,0 : 1 |
| Text | Ländername (Halo Papier) | `#5c5449` auf `#efe3c8` | 5,8 : 1 | ≥ 4,5 : 1 |
| Text | Flussname (Halo Papier) | `#2d5b5c` auf `#efe3c8` | 6,0 : 1 | ≥ 4,5 : 1 |
| Grafik | Rahmen der Schaltfläche | `#5c5449` auf `#f8f1e1` | 6,6 : 1 | ≥ 3,0 : 1 |
| Grafik | Griffleiste und Info-Symbol | `#5c5449` auf `#f8f1e1` | 6,6 : 1 | ≥ 3,0 : 1 |
| Grafik | Info-Symbol bei offener Legende (Scheibe auf Papier, „i“ auf Scheibe) | `#2a2621` und `#f8f1e1` | 13,3 : 1 | ≥ 3,0 : 1 |
| Text | Name in der Fläche, Rot | `#8c3127` auf `#dfc7ae` | 5,0 : 1 | ≥ 4,5 : 1 |
| Grafik | Grenzband auf Papier, Rot | `#8c3127` auf `#efe3c8` | 6,4 : 1 | ≥ 3,0 : 1 |
| Grafik | Marker in der Fläche, Rot | `#a03a28` auf `#dfc7ae` | 4,1 : 1 | ≥ 3,0 : 1 |
| Text | Name in der Fläche, Violett | `#584084` auf `#d7c9bd` | 5,2 : 1 | ≥ 4,5 : 1 |
| Grafik | Grenzband auf Papier, Violett | `#584084` auf `#efe3c8` | 6,6 : 1 | ≥ 3,0 : 1 |
| Grafik | Marker in der Fläche, Violett | `#a03a28` auf `#d7c9bd` | 4,1 : 1 | ≥ 3,0 : 1 |
| Text | Name in der Fläche, Ocker | `#7b440e` auf `#dccaaa` | 4,9 : 1 | ≥ 4,5 : 1 |
| Grafik | Grenzband auf Papier, Ocker | `#7b440e` auf `#efe3c8` | 6,2 : 1 | ≥ 3,0 : 1 |
| Grafik | Marker in der Fläche, Ocker | `#a03a28` auf `#dccaaa` | 4,2 : 1 | ≥ 3,0 : 1 |
| Text | Name in der Fläche, Grün | `#385a22` auf `#d2cdad` | 4,9 : 1 | ≥ 4,5 : 1 |
| Grafik | Grenzband auf Papier, Grün | `#385a22` auf `#efe3c8` | 6,2 : 1 | ≥ 3,0 : 1 |
| Grafik | Marker in der Fläche, Grün | `#a03a28` auf `#d2cdad` | 4,2 : 1 | ≥ 3,0 : 1 |

Kleinster Wert: Text 4,8 : 1, Grafik 3,3 : 1. Schmuck ohne Information (Relief) ist nicht geprüft.

Neue Farben müssen dieselben Grenzen einhalten. Auf dem warmen Papier wurden dafür die Overlay-Farben und die Küste gegenüber dem Muster der Variante A abgedunkelt.
