import type {
  ExpressionSpecification,
  FontFacesSpecification,
  GeoJSONSourceSpecification,
  LayerSpecification,
} from "maplibre-gl";
import waters from "../../data/waters.json";

/** MapLibre draws the glyphs from these files itself (#15); no glyph files needed. */
export const fontFaces: FontFacesSpecification = {
  Literata: "/schriften/literata-latin-400-normal.woff2",
  "Literata Italic": "/schriften/literata-latin-400-italic.woff2",
};

/** Only the German name; without one there is no label (FR-17, #121). */
const germanName: ExpressionSpecification = ["get", "name:de"];

// OSM sometimes holds the English name in name:de, e.g. „Sirwan River“ (#121).
const englishWords = [" River", " Creek", " Lake", " Sea", "Gulf "];
const hasGermanName: ExpressionSpecification = [
  "all",
  ["has", "name:de"],
  ...englishWords.map((word): ExpressionSpecification => [
    "!",
    ["in", word, germanName],
  ]),
];

const isSea: ExpressionSpecification = [
  "match",
  ["get", "kind"],
  ["ocean", "sea"],
  true,
  false,
];

type CssValue = (name: string) => string;

interface Water {
  kind: string;
  name: { de: string };
  common_name?: { de: string };
  labels: { lon: number; lat: number; minzoom?: number; maxzoom?: number }[];
}
const ownWaters: Water[] = waters;

/** As for places: the common name in brackets behind the Elberfelder one (#111). */
const displayName = ({ name, common_name }: Water) =>
  common_name ? `${name.de} (${common_name.de})` : name.de;

/** Own names of seas, lakes and rivers in atlas scale (FR-17a, data/waters.json). */
export const waterNames: GeoJSONSourceSpecification = {
  type: "geojson",
  data: {
    type: "FeatureCollection",
    features: ownWaters.flatMap((water) =>
      water.labels.map(({ lon, lat, minzoom = 0, maxzoom = 24, ...label }) => ({
        type: "Feature",
        properties: {
          kind: water.kind,
          name: displayName(water),
          minzoom,
          maxzoom,
          ...label,
        },
        geometry: { type: "Point", coordinates: [lon, lat] },
      })),
    ),
  },
};

/** The basemap names these waters elsewhere or differently; only the own names count. */
const notOwnName: ExpressionSpecification = [
  "!",
  [
    "in",
    germanName,
    [
      "literal",
      ownWaters.flatMap(({ name, common_name }) => [
        name.de,
        common_name?.de ?? name.de,
      ]),
    ],
  ],
];

/** Names from the basemap: only German ones the own data does not hold. */
const basemapName = (
  ...conditions: ExpressionSpecification[]
): ExpressionSpecification => ["all", ...conditions, hasGermanName, notOwnName];

const isKind = (kind: string): ExpressionSpecification => [
  "==",
  ["get", "kind"],
  kind,
];

/**
 * The own names from waterNames, placed and turned as the data says. They stay
 * where markers lie, drawn below them; other names give way to them (#103).
 */
export function ownWaterNameLayer(value: CssValue): LayerSpecification {
  return {
    id: "gewaessername-atlas",
    type: "symbol",
    source: "gewaessernamen",
    filter: [
      "all",
      [">=", ["zoom"], ["get", "minzoom"]],
      ["<", ["zoom"], ["get", "maxzoom"]],
    ],
    layout: {
      "text-field": ["get", "name"],
      "text-font": ["Literata Italic"],
      "text-size": ["case", isKind("sea"), 15, 13],
      "text-letter-spacing": ["case", isKind("sea"), 0.12, 0],
      "text-rotate": ["coalesce", ["get", "angle"], 0],
      "text-rotation-alignment": "map",
      "text-anchor": ["coalesce", ["get", "anchor"], "center"],
      // Turned names follow a river or coast in one line.
      "text-max-width": ["case", ["has", "angle"], 30, 8],
      "text-allow-overlap": true,
    },
    paint: {
      "text-color": value("--water-ink"),
      "text-halo-width": 3,
      "text-halo-color": [
        "case",
        isKind("river"),
        value("--paper"),
        value("--water"),
      ],
    },
  };
}

/** Names of seas, lakes and rivers (docs/design.md). */
export function waterLabelLayers(value: CssValue): LayerSpecification[] {
  const waterInk = { "text-color": value("--water-ink"), "text-halo-width": 3 };
  return [
    {
      id: "gewaessername",
      type: "symbol",
      source: "basiskarte",
      "source-layer": "water",
      filter: basemapName(["==", ["geometry-type"], "Point"]),
      layout: {
        "text-field": germanName,
        "text-font": ["Literata Italic"],
        "text-size": ["case", isSea, 15, 13],
        "text-letter-spacing": ["case", isSea, 0.12, 0],
      },
      paint: { ...waterInk, "text-halo-color": value("--water") },
    },
    {
      id: "flussname",
      type: "symbol",
      source: "basiskarte",
      "source-layer": "water",
      filter: basemapName(
        ["==", ["get", "kind"], "river"],
        ["==", ["geometry-type"], "LineString"],
      ),
      layout: {
        "symbol-placement": "line",
        "text-field": germanName,
        "text-font": ["Literata Italic"],
        "text-size": 13,
      },
      paint: { ...waterInk, "text-halo-color": value("--paper") },
    },
  ];
}

/** Today's countries with their German name from GISCO, kept discreet (FR-17). */
export function countryLabelLayer(value: CssValue): LayerSpecification {
  return {
    id: "laendername",
    type: "symbol",
    source: "laender",
    layout: {
      "text-field": ["get", "NAME_GERM"],
      "text-font": ["Literata"],
      "text-size": 12,
    },
    paint: {
      "text-color": value("--ink-muted"),
      "text-halo-color": value("--paper"),
      "text-halo-width": 3,
    },
  };
}
