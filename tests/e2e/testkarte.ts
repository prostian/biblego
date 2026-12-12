// Testseite für die Kartentests (karte-*.spec.ts): der Kartenstil der App mit
// 2.000 Markern und 30 beschrifteten Overlay-Flächen aus Zufallsdaten (#15, #48).
// Läuft über den Vite-Entwicklungsserver, weil sie nicht in dist/ gehört.
import * as maplibregl from "maplibre-gl";
import type { GeoJSONSourceSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { Protocol } from "pmtiles";
import { createStyle } from "../../src/map/stil";
import "../../src/ui/gestaltung.css";
import { pinPath } from "../../src/ui/symbole";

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

function marker(): Feature {
  const coordinates = [around(35.5, 16), around(32, 10)];
  return {
    type: "Feature",
    properties: {},
    geometry: { type: "Point", coordinates },
  };
}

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

function pinImage(color: string): ImageData {
  const context = document.createElement("canvas").getContext("2d")!;
  context.canvas.width = 44;
  context.canvas.height = 60;
  context.setTransform(2, 0, 0, 2, 22, 58);
  context.fillStyle = color;
  context.strokeStyle = "#fff";
  context.lineWidth = 1.5;
  context.fill(new Path2D(pinPath));
  context.stroke(new Path2D(pinPath));
  return context.getImageData(0, 0, 44, 60);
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

function addMarkers(map: maplibregl.Map, css: CSSStyleDeclaration) {
  map.addImage("pin", pinImage(css.getPropertyValue("--marker")), {
    pixelRatio: 2,
  });
  const markers = Array.from({ length: 2000 }, marker);
  map.addSource("marker", { type: "geojson", data: collection(markers) });
  map.addLayer({
    id: "marker",
    type: "symbol",
    source: "marker",
    layout: {
      "icon-image": "pin",
      "icon-anchor": "bottom",
      "icon-allow-overlap": true,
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
  addMarkers(map, css);
  map.once("idle", () => Object.assign(window, { testMap: map }));
});
