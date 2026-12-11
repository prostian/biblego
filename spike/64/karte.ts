// Spike #64: Karte aus einer PMTiles-Datei. Der Service Worker speichert jede
// geladene Byte-Spanne; nach dem Neuladen ohne Netz erscheinen die gesehenen
// Ausschnitte. Die Statuszeile zeigt, wie viel gespeichert ist.
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
// MapLibre 6 lädt den Worker als eigene Datei; Vite muss sie mit ausliefern.
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { Protocol } from "pmtiles";

// ?karte=<name> simuliert einen neuen Stand der Kartendatei (offline.spec.ts).
const mapFile =
  new URLSearchParams(location.search).get("karte") ?? "spike-64.pmtiles";
const mapUrl = `${location.origin}/karten/${mapFile}`;
const status = {
  entries: 0,
  bytes: 0,
  usage: 0,
  tileErrors: 0,
  swReadyMs: 0,
  lastError: "",
};
Object.assign(window, { spikeStatus: status });

// Beim ersten Besuch übernimmt der Service Worker die Seite erst nach der
// Installation. Anfragen davor (Kopf der Kartendatei) würden nicht gespeichert.
async function serviceWorkerControls(): Promise<void> {
  await navigator.serviceWorker.register("/spike-64-sw.js");
  if (navigator.serviceWorker.controller) return;
  await new Promise((resolve) =>
    navigator.serviceWorker.addEventListener("controllerchange", resolve, {
      once: true,
    }),
  );
  // Nur im Prototyp: Seite, JS und CSS des ersten Besuchs noch einmal über den
  // Service Worker laden, damit sie offline da sind. In #43 speichert Workbox
  // sie bei der Installation vorab.
  const appFiles = performance
    .getEntriesByType("resource")
    .map((entry) => entry.name);
  await Promise.all([location.pathname, ...appFiles].map((url) => fetch(url)));
}

async function measureMapCache(): Promise<void> {
  let entries = 0;
  let bytes = 0;
  for (const name of await caches.keys()) {
    if (!name.startsWith("karte ")) continue;
    const cache = await caches.open(name);
    for (const request of await cache.keys()) {
      const response = await cache.match(request);
      entries++;
      bytes += (await response!.blob()).size;
    }
  }
  Object.assign(status, {
    entries,
    bytes,
    usage: (await navigator.storage.estimate()).usage ?? 0,
  });
}

async function showStatus(): Promise<void> {
  await measureMapCache();
  const mb = (bytes: number) => (bytes / 1e6).toFixed(2).replace(".", ",");
  document.querySelector("#netz")!.textContent = navigator.onLine
    ? "Online"
    : "Offline";
  document.querySelector("#speicher")!.textContent =
    `Kartenteile: ${status.entries} Spannen, ${mb(status.bytes)} MB · Speicher der Seite: ${mb(status.usage)} MB`;
}

async function clearMapCache(): Promise<void> {
  for (const name of await caches.keys())
    if (name.startsWith("karte ")) await caches.delete(name);
  await showStatus();
}

function createMap(): maplibregl.Map {
  maplibregl.setWorkerUrl(workerUrl);
  const protocol = new Protocol();
  maplibregl.addProtocol("pmtiles", protocol.tile);
  const polygons = [
    "==",
    ["geometry-type"],
    "Polygon",
  ] as maplibregl.FilterSpecification;
  return new maplibregl.Map({
    container: "karte",
    hash: true,
    center: [35.2, 31.8],
    zoom: 5,
    style: {
      version: 8,
      sources: { basis: { type: "vector", url: `pmtiles://${mapUrl}` } },
      layers: [
        {
          id: "papier",
          type: "background",
          paint: { "background-color": "#b9cfd6" },
        },
        {
          id: "land",
          type: "fill",
          source: "basis",
          "source-layer": "earth",
          paint: { "fill-color": "#efe4c8" },
        },
        {
          id: "wasser",
          type: "fill",
          source: "basis",
          "source-layer": "water",
          filter: polygons,
          paint: { "fill-color": "#b9cfd6" },
        },
      ],
    },
  });
}

await serviceWorkerControls();
status.swReadyMs = Math.round(performance.now());
const map = createMap();
async function measure(): Promise<typeof status> {
  await showStatus();
  return { ...status };
}
Object.assign(window, { spikeMap: map, spikeMeasure: measure });
map.on("error", (event) => {
  status.tileErrors++;
  status.lastError = event.error.message;
});
map.on("idle", showStatus);
addEventListener("online", showStatus);
addEventListener("offline", showStatus);
document.querySelector("#leeren")!.addEventListener("click", clearMapCache);
