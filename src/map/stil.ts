import type { LayerSpecification, StyleSpecification } from "maplibre-gl";
import sources from "../../data/sources.json";
import {
  countryLabelLayer,
  fontFaces,
  ownWaterNameLayer,
  waterLabelLayers,
  waterNames,
} from "./beschriftung";
import { stand } from "./kartendateien.json";

type CssValue = (name: string) => string;

const file = (name: string) => `/karten/${name}-${stand}`;

/** Attribution of the map files from data/sources.json (NFR-07); the app shows it next to the map (FR-11). */
export const mapCredits = [
  "protomaps-osm",
  "natural-earth-relief",
  "gisco-countries",
].map((id) => {
  const source = sources.find((entry) => entry.id === id);
  if (!source) throw new Error(`Quelle ${id} fehlt in data/sources.json`);
  return { text: source.attribution, url: source.url };
});

const mapSources: StyleSpecification["sources"] = {
  basiskarte: {
    type: "vector",
    url: `pmtiles://${file("basiskarte")}.pmtiles`,
  },
  relief: {
    type: "raster",
    url: `pmtiles://${file("relief")}.pmtiles`,
    tileSize: 256,
  },
  grenzen: { type: "geojson", data: `${file("grenzen")}.geojson` },
  laender: { type: "geojson", data: `${file("laender")}.geojson` },
  gewaessernamen: waterNames,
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
function riverLayers(value: CssValue): LayerSpecification[] {
  const river = { "line-color": value("--coast"), "line-width": 1.5 };
  return [
    {
      id: "fluss-atlas",
      type: "line",
      source: "basiskarte",
      // Large rivers from Natural Earth until the basemap's own start (#103)
      "source-layer": "fluesse",
      maxzoom: 9,
      paint: river,
    },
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
      paint: river,
    },
  ];
}

function waterLayers(value: CssValue): LayerSpecification[] {
  return [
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
      ...riverLayers(value),
      ...waterLayers(value),
      borderLayer(value),
      ...waterLabelLayers(value),
      countryLabelLayer(value),
      ownWaterNameLayer(value),
    ],
  };
}
