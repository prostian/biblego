# Definition of Done

Gilt für jeden Pull Request. Dieses Dokument ist maßgeblich. Die Checkliste steht wortgleich in `.github/pull_request_template.md`: Bei jeder Änderung hier die PR-Vorlage mitziehen.

## Jeder Pull Request

- [ ] Issue verlinkt (`Closes #<nr>`), Akzeptanzkriterien erfüllt und belegt
- [ ] `npm run validate`, Lint, Typen, Unit- und E2E-Tests grün
- [ ] Keine neue Datenquelle ohne Eintrag in `data/sources.json`
- [ ] Neue Laufzeit-Abhängigkeit oder Datenquelle: Technologie-Tabelle in `README.md` nachgezogen

## Zusätzlich bei Oberfläche: Mobile first (NFR-08)

Ohne Oberfläche wird im Pull Request „keine Oberfläche“ vermerkt, statt diese Punkte anzukreuzen.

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

## Geräte

- **Je Pull Request:** Browser-Viewport bei 320 px und 360 × 640 px. Die E2E-Tests laufen im mobilen Viewport (Playwright-Projekt `mobil`) und zusätzlich auf Desktop (`desktop`).
- **Abnahme auf echten Geräten:** Galaxy S25 und iPhone 15 oder neuer. Der Stakeholder prüft am Ende jedes Meilensteins auf der Staging-Adresse (Branch `dev`), nicht je Pull Request.
- **Mindestgeräte:** Galaxy S10, iPhone 11 und ältere Laptops müssen flüssig laufen. Geprüft wird das simuliert in der CI (NFR-01, #40).
