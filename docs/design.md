# Gestaltungsleitfaden (Entwurf)

> **Entwurf mit zwei Varianten zur Wahl (#60).** Nach der Wahl des Stakeholders bleibt eine Variante; dieser Leitfaden wird dann fertiggeschrieben. Die Abnahme auf der echten Karte folgt mit #48.

Stil: **klassischer Bibelatlas**, kein dunkler Modus (NFR-10). **Lesbarkeit geht vor Anmutung:** Text ≥ 4,5 : 1, Grafik ≥ 3 : 1 (WCAG 2.2 AA, NFR-02). Atlas-Schmuck nur, wenn er am Handy keinen Platz kostet.

- **Werte:** `src/ui/gestaltung.css` (CSS-Variablen). Oberflächen nutzen nur diese Variablen, keine eigenen Farbwerte.
- **Muster:** `docs/mockups/gestaltung-muster.html`, aufrufbar mit `npm run dev` unter `/docs/mockups/gestaltung-muster.html` (Variante B: `?variant=b`). Die Musterkarte ist ein statisches SVG; Lage, Grenzen und Relief sind schematisch.

| | Variante A | Variante B |
|---|---|---|
| Schrift | Literata | Alegreya |
| Anmutung | hell, sachlich | wärmer, historischer |
| Gradnetz | nein | ja, fein |
| Schummerung | 14 % | 20 % |

## Farben

| Rolle | Variable | A | B |
|---|---|---|---|
| Land (Papier) | `--paper` | `#f5f0e4` | `#efe3c8` |
| Bereich unten, Schaltflächen | `--panel` | `#fbf8f1` | `#f8f1e1` |
| Wasser | `--water` | `#b9d3cf` | `#a9c5bb` |
| Küste, Flüsse | `--coast` | `#5b8a85` | `#557f74` |
| Gewässernamen | `--water-ink` | `#2d5b5c` | `#234f47` |
| Text, Ortsnamen | `--ink` | `#2a2621` | `#2e251b` |
| Nebentext, Rahmen | `--ink-muted` | `#5c5449` | `#5a4e3e` |
| Marker | `--marker` | `#a03a28` | `#963524` |
| Cluster, Abzeichen | `--cluster` | `#6e2c1c` | `#682a1b` |
| Route | `--route` | `#7a3b12` | `#73380f` |
| Heutige Grenze | `--border-today` | `#6f6a62` | `#6b6253` |
| Gradnetz | `--graticule` | – | `#8a7a5e` |
| Overlay Rot | `--unit-red` | `#983226` | `#8c3127` |
| Overlay Violett | `--unit-violet` | `#5f4691` | `#584084` |
| Overlay Ocker | `--unit-ochre` | `#874a0e` | `#7b440e` |
| Overlay Grün | `--unit-green` | `#3a6224` | `#385a22` |

## Schriften

| Zweck | Schrift |
|---|---|
| Kartenbeschriftung, Überschriften, Bibeltext | Serifenschrift der Variante (`--font-serif`) |
| Bedienung, Nebentext, Zahlen | Systemschrift (`--font-ui`: `system-ui`), kein Download |

- **Lizenz und Herkunft:** SIL OFL 1.1, ohne reservierten Schriftnamen, selbst gehostet unter `public/schriften/` mit Lizenztext; eingetragen in `data/sources.json`.
- **Zeichenumfang:** nur lateinischer Teilsatz (Latin-1, dazu u. a. „ “ – —). Er deckt alle deutschen Namen in `data/` ab.
- **Schnitte:** 400, 400 kursiv, 600. Der Browser lädt einen Schnitt erst, wenn Text ihn braucht.

| Datei | A: Literata | B: Alegreya |
|---|---|---|
| 400 | 20 420 Byte | 22 884 Byte |
| 400 kursiv | 21 148 Byte | 23 156 Byte |
| 600 | 21 860 Byte | 24 448 Byte |
| **Summe** | **63 428 Byte (62 KB)** | **70 488 Byte (69 KB)** |

- **Karte:** MapLibre zeichnet Beschriftungen aus eigenen Glyphen-Dateien. Sie werden mit #48 aus derselben Schrift erzeugt.

**Größen:**

| Element | Größe |
|---|---|
| Ortsname | 13 px (A), 14 px (B); Hauptort 1 px größer, 600 |
| Gewässer | wie Ortsname, kursiv; Meer 2 px größer, gesperrt |
| Name einer historischen Einheit | 12 px, 600, Versalien, Sperrung 0,16 em |
| Überschrift im Bereich unten | 22 px, 600 |
| Bibeltext | 17 px, Zeilenhöhe 1,5 |
| Bedienung | 15–16 px; Nebentext 14 px |
| Mindestgröße | 12 px, auch für Zahlen in Markern |

Beschriftungen auf der Karte haben einen **Halo** von 3 px in der Farbe des Untergrunds (Papier, Wasser oder Fläche).

## Abstände

- Raster 4 px: `--space-1` 4 px, `--space-2` 8 px, `--space-3` 12 px, `--space-4` 16 px, `--space-6` 24 px
- Touch-Ziele mindestens `--touch` 44 px (NFR-08), auch bei kleineren Markern
- Ecken `--radius` 4 px; Schaltflächen schlicht: 1 px Rahmen in `--ink-muted`, Hintergrund `--panel`

## Marker

| Element | Stil |
|---|---|
| Ereignis | Tropfen 20 × 28 px in `--marker`, weißer Rand 1,5 px, weißes Symbol (Symbole je Kategorie: #55) |
| Mehrere Ereignisse an einem Ort | Tropfen mit Abzeichen: Kreis 18 px in `--cluster`, weißer Rand, Zahl weiß 12 px fett |
| Gruppe naher Orte | Kreis 30 px in `--cluster`, weißer Rand 2 px, Zahl weiß 13 px fett |
| Ort ohne Ereignis | Punkt 6,4 px in `--ink`, Rand in `--paper` |

Darstellung der Unsicherheit (gesichert, wahrscheinlich, umstritten, geerbt) folgt mit #19.

## Flächen (Overlay)

Wie im Mock-up `docs/mockups/mockup-overlay-v1.png`:

- **Fläche:** Farbe der Einheit mit `--area-mix` Deckkraft (A 16 %, B 18 %)
- **Grenzband:** gestrichelt 1,5 px, Strich 6 px, Lücke 3 px, in der vollen Farbe der Einheit
- **Name:** Versalien, mittig, in der vollen Farbe, Halo in der Flächenfarbe
- **Palette:** Rot, Violett, Ocker, Grün. Die Zuordnung je Einheit über `style_group` und weitere Farben nach denselben Kontrastregeln folgen mit #29, ebenso Strichmuster für Farbsehschwäche.

## Linien

| Linie | Stil |
|---|---|
| Route | 2,5 px durchgezogen, `--route`, runde Enden |
| Route, Verlauf rekonstruiert | 3 px gepunktet, `--route` |
| Heutige Staatsgrenze | 1 px, `--border-today` |
| Küste | 1 px, `--coast` |
| Fluss | 1,5 px, `--coast` |
| Gradnetz (nur B) | 0,5 px, `--graticule`; Schmuck, trägt keine Information |

## Relief

Zurückhaltende Schummerung: Licht aus Nordwesten (315°), multiplikativ über Land und Flächen, Deckkraft `--relief-opacity`. Beschriftungen bleiben durch den Halo lesbar.

## Kontraste

Berechnet nach WCAG 2.2 aus den Werten in `src/ui/gestaltung.css`. Halbtransparente Flächen sind mit dem Papier verrechnet.

| Art | Prüfung | A | B | Grenze |
|---|---|---|---|---|
| Text | Ortsname (Halo Papier) | 13,2 : 1 | 11,8 : 1 | ≥ 4,5 : 1 |
| Text | Fließtext im Bereich unten | 14,2 : 1 | 13,4 : 1 | ≥ 4,5 : 1 |
| Text | Nebentext im Bereich unten | 7,0 : 1 | 7,2 : 1 | ≥ 4,5 : 1 |
| Text | Hinweis und Gradnetz-Zahlen auf Papier | 6,5 : 1 | 6,4 : 1 | ≥ 4,5 : 1 |
| Text | Gewässername (Halo Wasser) | 4,8 : 1 | 5,0 : 1 | ≥ 4,5 : 1 |
| Text | Zahl in Cluster und Abzeichen | 10,3 : 1 | 10,8 : 1 | ≥ 4,5 : 1 |
| Grafik | Marker auf Papier | 5,9 : 1 | 5,8 : 1 | ≥ 3,0 : 1 |
| Grafik | Platzhalter-Symbol im Marker | 6,7 : 1 | 7,4 : 1 | ≥ 3,0 : 1 |
| Grafik | Route auf Papier | 7,5 : 1 | 7,2 : 1 | ≥ 3,0 : 1 |
| Grafik | Küstenlinie auf Papier | 3,4 : 1 | 3,5 : 1 | ≥ 3,0 : 1 |
| Grafik | Heutige Grenze auf Papier | 4,7 : 1 | 4,7 : 1 | ≥ 3,0 : 1 |
| Grafik | Rahmen der Schaltfläche | 7,0 : 1 | 7,2 : 1 | ≥ 3,0 : 1 |
| Text | Name in der Fläche, Rot (GALILÄA) | 5,1 : 1 | 4,8 : 1 | ≥ 4,5 : 1 |
| Grafik | Grenzband auf Papier, Rot (GALILÄA) | 6,6 : 1 | 6,4 : 1 | ≥ 3,0 : 1 |
| Grafik | Marker in der Fläche, Rot (GALILÄA) | 4,6 : 1 | 4,4 : 1 | ≥ 3,0 : 1 |
| Text | Name in der Fläche, Violett (SAMARIEN) | 5,3 : 1 | 5,1 : 1 | ≥ 4,5 : 1 |
| Grafik | Grenzband auf Papier, Violett (SAMARIEN) | 6,7 : 1 | 6,6 : 1 | ≥ 3,0 : 1 |
| Grafik | Marker in der Fläche, Violett (SAMARIEN) | 4,7 : 1 | 4,5 : 1 | ≥ 3,0 : 1 |
| Text | Name in der Fläche, Ocker (JUDÄA) | 4,8 : 1 | 4,7 : 1 | ≥ 4,5 : 1 |
| Grafik | Grenzband auf Papier, Ocker (JUDÄA) | 6,1 : 1 | 6,2 : 1 | ≥ 3,0 : 1 |
| Grafik | Marker in der Fläche, Ocker (JUDÄA) | 4,7 : 1 | 4,5 : 1 | ≥ 3,0 : 1 |
| Text | Name in der Fläche, Grün (DEKAPOLIS) | 5,0 : 1 | 4,8 : 1 | ≥ 4,5 : 1 |
| Grafik | Grenzband auf Papier, Grün (DEKAPOLIS) | 6,3 : 1 | 6,2 : 1 | ≥ 3,0 : 1 |
| Grafik | Marker in der Fläche, Grün (DEKAPOLIS) | 4,7 : 1 | 4,5 : 1 | ≥ 3,0 : 1 |

Kleinster Wert: Text A 4,8 : 1, B 4,7 : 1; Grafik A 3,4 : 1, B 3,5 : 1.
