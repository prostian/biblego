import type { LayerSpecification, StyleSpecification } from "maplibre-gl";
import sources from "../../data/sources.json";
import { countryLabelLayer, fontFaces, waterLabelLayers } from "./beschriftung";
import { stand } from "./kartendateien.json";

type CssValue = (name: string) => string;

const file = (name: string) => `/karten/${name}-${stand}`;

/** Attribution from data/sources.json, linked to the source's page (NFR-07). */
function attribution(id: string): string {
  const source = sources.find((entry) => entry.id === id);
  if (!source) throw new Error(`Quelle ${id} fehlt in data/sources.json`);
  return `<a href="${source.url}">${source.attribution}</a>`;
}

const mapSources: StyleSpecification["sources"] = {
  basiskarte: {
    type: "vector",
    url: `pmtiles://${file("basiskarte")}.pmtiles`,
    attribution: attribution("protomaps-osm"),
  },
  relief: {
    type: "raster",
    url: `pmtiles://${file("relief")}.pmtiles`,
    tileSize: 256,
    attribution: attribution("natural-earth-relief"),
  },
  grenzen: {
    type: "geojson",
    data: `${file("grenzen")}.geojson`,
    attribution: attribution("gisco-countries"),
  },
  laender: {
    type: "geojson",
    data: `${file("laender")}.geojson`,
    attribution: attribution("gisco-countries"),
  },
};

function landLayers(value: CssValue): LayerSpecification[] {
  return [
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
  ];
}

/** Rivers lie below the water areas, so they do not cross lakes. */
function waterLayers(value: CssValue): LayerSpecification[] {
  return [
    {
      id: "fluss",
      type: "line",
      source: "basiskarte",
      "source-layer": "water",
      filter: [
        "all",
        ["==", ["get", "kind"], "river"],
        ["==", ["geometry-type"], "LineString"],
      ],
      paint: { "line-color": value("--coast"), "line-width": 1.5 },
    },
    {
      id: "wasser",
      type: "fill",
      source: "basiskarte",
      "source-layer": "water",
      // The river line suffices; simplified riverbanks show up as wedges.
      filter: ["!=", ["get", "kind"], "river"],
      paint: { "fill-color": value("--water") },
    },
    {
      id: "kueste",
      type: "line",
      source: "basiskarte",
      "source-layer": "water",
      // Only sea and lakes; small ponds and reservoirs would look restless.
      filter: [
        "any",
        ["==", ["get", "kind"], "ocean"],
        ["==", ["get", "kind_detail"], "lake"],
      ],
      paint: { "line-color": value("--coast"), "line-width": 1 },
    },
  ];
}

/** Today's borders from GISCO – none below country level (FR-17). */
const borderLayer = (value: CssValue): LayerSpecification => ({
  id: "grenze",
  type: "line",
  source: "grenzen",
  paint: { "line-color": value("--border-today"), "line-width": 1 },
});

/** Atlas-style basemap; colors are the CSS variables of docs/design.md. */
export function createStyle(css: CSSStyleDeclaration): StyleSpecification {
  const value = (name: string) => css.getPropertyValue(name).trim();
  return {
    version: 8,
    sources: mapSources,
    "font-faces": fontFaces,
    layers: [
      ...landLayers(value),
      ...waterLayers(value),
      borderLayer(value),
      ...waterLabelLayers(value),
      countryLabelLayer(value),
    ],
  };
}
