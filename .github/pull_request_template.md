Closes #

## Akzeptanzkriterien

<!-- Jedes Kriterium aus dem Issue abhaken und belegen: Test, Screenshot oder Messwert. -->

- [ ]

## Definition of Done

Erläuterung: `docs/definition-of-done.md`

- [ ] Issue verlinkt (`Closes #<nr>`), Akzeptanzkriterien erfüllt und belegt
- [ ] `npm run validate`, Lint, Typen, Unit- und E2E-Tests grün
- [ ] Keine neue Datenquelle ohne Eintrag in `data/sources.json`
- [ ] Neue Laufzeit-Abhängigkeit oder Datenquelle: Technologie-Tabelle in `README.md` nachgezogen

## Mobile first (NFR-08)

<!-- Ohne Oberfläche: nur „Keine Oberfläche“ ankreuzen und die übrigen Punkte löschen. -->

- [ ] Keine Oberfläche

- [ ] Entwurf zuerst für 360 × 640 px (Hochformat)
- [ ] Voll bedienbar bei 320 px, ohne horizontales Scrollen
- [ ] Einhandbedienung: Hauptaktionen im unteren Bildschirmdrittel
- [ ] Touch-Ziele ≥ 44 × 44 px, Abstand ≥ 8 px
- [ ] Keine Funktion nur über Hover, Rechtsklick oder Tastatur
- [ ] Kartengesten kollidieren nicht mit Bottom Sheet oder Seiten-Scrollen
- [ ] Schriftgröße folgt der Systemeinstellung; bei 200 % kein Layout-Bruch
- [ ] Safe Areas respektiert
- [ ] 320 px und 360 × 640 px im Browser-Viewport geprüft (Screenshot im PR)
- [ ] Performance-Budget NFR-01 eingehalten
- [ ] Desktop nutzt dieselben Komponenten

<!-- Screenshots bei 320 px und 360 × 640 px -->
