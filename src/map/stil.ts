import type { StyleSpecification } from "maplibre-gl";
import sources from "../../data/sources.json";
import { stand } from "./kartendateien.json";

const file = (name: string) => `pmtiles:///karten/${name}-${stand}.pmtiles`;

/** Attribution from data/sources.json, linked to the source's page (NFR-07). */
function attribution(id: string): string {
  const source = sources.find((entry) => entry.id === id);
  if (!source) throw new Error(`Quelle ${id} fehlt in data/sources.json`);
  return `<a href="${source.url}">${source.attribution}</a>`;
}

const mapSources: StyleSpecification["sources"] = {
  basiskarte: {
    type: "vector",
    url: file("basiskarte"),
    attribution: attribution("protomaps-osm"),
  },
  relief: {
    type: "raster",
    url: file("relief"),
    tileSize: 256,
    attribution: attribution("natural-earth-relief"),
  },
};

/** Basemap with land, water and relief; colors are the CSS variables of docs/design.md. */
export function createStyle(css: CSSStyleDeclaration): StyleSpecification {
  const value = (name: string) => css.getPropertyValue(name).trim();
  return {
    version: 8,
    sources: mapSources,
    layers: [
      {
        id: "meer",
        type: "background",
        paint: { "background-color": value("--water") },
      },
      {
        id: "land",
        type: "fill",
        source: "basiskarte",
        "source-layer": "earth",
        paint: { "fill-color": value("--paper") },
      },
      {
        id: "relief",
        type: "raster",
        source: "relief",
        paint: { "raster-opacity": Number(value("--relief-opacity")) },
      },
      {
        id: "wasser",
        type: "fill",
        source: "basiskarte",
        "source-layer": "water",
        paint: { "fill-color": value("--water") },
      },
    ],
  };
}
