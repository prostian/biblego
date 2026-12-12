import type {
  ExpressionSpecification,
  FontFacesSpecification,
  LayerSpecification,
} from "maplibre-gl";

/** MapLibre draws the glyphs from these files itself (#15); no glyph files needed. */
export const fontFaces: FontFacesSpecification = {
  Literata: "/schriften/literata-latin-400-normal.woff2",
  "Literata Italic": "/schriften/literata-latin-400-italic.woff2",
};

/** German name, else Latin or English – never the local name (FR-17). */
const germanName: ExpressionSpecification = [
  "coalesce",
  ["get", "name:de"],
  ["get", "name:latin"],
  ["get", "name:en"],
];

const isSea: ExpressionSpecification = [
  "match",
  ["get", "kind"],
  ["ocean", "sea"],
  true,
  false,
];

type CssValue = (name: string) => string;

/** Names of seas, lakes and rivers (docs/design.md). */
export function waterLabelLayers(value: CssValue): LayerSpecification[] {
  const waterInk = { "text-color": value("--water-ink"), "text-halo-width": 3 };
  return [
    {
      id: "gewaessername",
      type: "symbol",
      source: "basiskarte",
      "source-layer": "water",
      filter: ["==", ["geometry-type"], "Point"],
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
      filter: [
        "all",
        ["==", ["get", "kind"], "river"],
        ["==", ["geometry-type"], "LineString"],
      ],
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
