// Testseite für die Kartentests (karte-*.spec.ts): der Kartenstil und die Marker
// der App mit 2.000 Orten und 30 beschrifteten Overlay-Flächen aus Zufallsdaten
// (#15, #17, #48).
// Läuft über den Vite-Entwicklungsserver, weil sie nicht in dist/ gehört.
import * as maplibregl from "maplibre-gl";
import type { GeoJSONSourceSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { Protocol } from "pmtiles";
import { markerImages } from "../../src/features/karte/markerbild";
import { addMarkers } from "../../src/map/marker";
import { createStyle } from "../../src/map/stil";
import "../../src/ui/gestaltung.css";
import { categorySymbols } from "../../src/ui/symbole";

maplibregl.setWorkerUrl(workerUrl);
maplibregl.addProtocol("pmtiles", new Protocol().tile);

type FeatureCollection = Extract<
  GeoJSONSourceSpecification["data"],
  { type: "FeatureCollection" }
>;
type Feature = FeatureCollection["features"][number];

// Same data on every run.
let seed = 15;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const around = (center: number, spread: number) =>
  center + (random() - 0.5) * spread;

const collection = (features: Feature[]): FeatureCollection => ({
  type: "FeatureCollection",
  features,
});

const symbols = [...Object.keys(categorySymbols), "gemischt"];

const place = (index: number) => ({
  id: `ort-${index}`,
  lon: around(35.5, 16),
  lat: around(32, 10),
  count: 1 + Math.floor(random() * 3),
  symbol: symbols[Math.floor(random() * symbols.length)],
  // All three looks, so the frame rate includes the blur of disputed places (#19).
  confidence: ["secure", "probable", "disputed"][Math.floor(random() * 3)],
});

function area(index: number): Feature {
  const [lng, lat] = [around(36, 24), around(33, 14)];
  const radius = 0.5 + random() * 2;
  const ring = Array.from({ length: 48 }, (_, i) => {
    const angle = (i / 48) * 2 * Math.PI;
    const r = radius * (0.8 + random() * 0.4);
    return [lng + r * Math.cos(angle), lat + r * Math.sin(angle)];
  });
  return {
    type: "Feature",
    properties: { name: `Reich ${index + 1}` },
    geometry: { type: "Polygon", coordinates: [[...ring, ring[0]]] },
  };
}

function addAreas(map: maplibregl.Map, css: CSSStyleDeclaration) {
  const color = css.getPropertyValue("--unit-red");
  const areas = Array.from({ length: 30 }, (_, i) => area(i));
  map.addSource("flaechen", { type: "geojson", data: collection(areas) });
  map.addLayer({
    id: "flaeche",
    type: "fill",
    source: "flaechen",
    paint: { "fill-color": color, "fill-opacity": 0.16 },
  });
  map.addLayer({
    id: "grenzband",
    type: "line",
    source: "flaechen",
    paint: { "line-color": color, "line-width": 1.5, "line-dasharray": [4, 2] },
  });
  map.addLayer({
    id: "name",
    type: "symbol",
    source: "flaechen",
    layout: {
      "text-field": ["get", "name"],
      "text-font": ["Literata SemiBold"],
      "text-size": 12,
      "text-transform": "uppercase",
      "text-letter-spacing": 0.16,
    },
    paint: {
      "text-color": color,
      "text-halo-color": css.getPropertyValue("--paper"),
      "text-halo-width": 3,
    },
  });
}

const container = document.getElementById("karte")!;
const css = getComputedStyle(container);
const style = createStyle(css);
style["font-faces"] = {
  ...style["font-faces"],
  "Literata SemiBold": "/schriften/literata-latin-600-normal.woff2",
};
const map = new maplibregl.Map({
  container,
  style,
  center: [35.2, 31.8],
  zoom: 5,
});

map.on("load", () => {
  addAreas(map, css);
  const places = Array.from({ length: 2000 }, (_, index) => place(index));
  addMarkers(map, places, {
    images: markerImages(css),
    onSelect: () => {},
    coveredBottom: () => 0,
  });
  map.once("idle", () => Object.assign(window, { testMap: map }));
});
