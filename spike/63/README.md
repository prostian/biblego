# Spike #63 – Prototyp, wird nicht gemergt

Messskripte, die Kopf und Verzeichnisse einer PMTiles-Datei per HTTP-Range lesen. Ohne externe Programme, nur Node.

| Skript | Misst |
|---|---|
| `groesse.mjs <url> <west,süd,ost,nord> <maxzoom>` | Größe eines Ausschnitts je Zoomstufe, wie `pmtiles extract` |
| `ebenen.mjs <url> <bbox> <zoom> <jede-k-te>` | Anteil der Vektorebenen an einer Stichprobe |
| `gefiltert.mjs <url> <bbox> <maxzoom>` | Größe, wenn nur `earth` und `water` (bzw. `+places`) behalten werden |

Quelle im Spike: `https://build.protomaps.com/20261210.pmtiles`, Ausschnitt `-10,12,64,48`. Ergebnisse siehe ADR 0001, Abschnitt „Ergebnis S-01“.
