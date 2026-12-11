# Spike S-02 (#64): Kartenausschnitte offline speichern

Prototyp, wird nicht gemergt. Ergebnis steht in `docs/adr/0001-architektur.md`.

| Datei | Zweck |
|---|---|
| `index.html`, `karte.ts` | Karte aus `/karten/spike-64.pmtiles` (Levante, Zoom bis 9, alle Ebenen); Statuszeile mit gespeicherten Spannen und Speicher |
| `../../public/spike-64-sw.js` | Service Worker: speichert jede geladene Byte-Spanne der Kartendatei und liefert sie offline aus |
| `offline.spec.ts` | Sitzung ansehen, Netz aus, neu laden: gesehene Ausschnitte erscheinen, ein ungesehener nicht |
| `gefiltert.mjs` | rechnet die gespeicherten Spannen auf eine Datei nur mit `earth` und `water` um |

Die Kartendatei entsteht im Deploy-Build (`biblego-build.yaml`, Schritt „Spike 64 map file“) und liegt nicht im Repo.

Lokal:

```sh
pmtiles extract https://build.protomaps.com/20261210.pmtiles spike-64.pmtiles --bbox=29,27,40,38 --maxzoom=9
npx vite build && mkdir -p dist/karten && cp spike-64.pmtiles dist/karten/
SHOTS=<ordner> npx playwright test -c spike/64/playwright.config.ts
node spike/64/gefiltert.mjs spike-64.pmtiles <ordner>/spannen.json
```

Gegen die Branch-Adresse: `BASE_URL=https://… npx playwright test -c spike/64/playwright.config.ts`
