import {
  type CircleLayerSpecification,
  type ExpressionSpecification,
  type GeoJSONSource,
  type GeoJSONSourceSpecification,
  LngLatBounds,
  type Map as MapLibreMap,
  type MapMouseEvent,
  type Point,
  type PointLike,
  type SymbolLayerSpecification,
} from "maplibre-gl";

/** Ein Marker je Ort; `count` zählt die Ereignisse dort (FR-12). */
export interface PlaceMarker {
  id: string;
  lon: number;
  lat: number;
  count: number;
  /** Kategorie aller Ereignisse am Ort oder „gemischt“ */
  symbol: string;
  /** Sicherheit der Lage: secure, probable oder disputed (FR-14) */
  confidence: string;
}

/** Zeichnet die Markerbilder; die Karte fragt jedes erst ab, wenn sie es braucht. */
export interface MarkerImages {
  place(
    marker: Pick<PlaceMarker, "symbol" | "count" | "confidence">,
    pixelRatio: number,
  ): ImageData;
  group(count: number, pixelRatio: number): ImageData;
}

export interface MarkerOptions {
  images: MarkerImages;
  onSelect(placeId: string): void;
  /** Measures what covers the map from below right now, e.g. the sheet, in px. */
  coveredBottom(): number;
}

const LAYER = "marker";
// The chosen place on its own, above all groups: in a group it would not show (#18).
const CHOSEN = "auswahl";
// Half the touch target of 44 px (NFR-08): a tap next to a marker still hits it.
const REACH = 22;

const isGroup: ExpressionSpecification = ["has", "point_count"];

function addImage(map: MapLibreMap, id: string, images: MarkerImages) {
  const [kind, ...parts] = id.split(":");
  const pixelRatio = window.devicePixelRatio;
  const [symbol, count, confidence] = parts;
  const image =
    kind === "gruppe"
      ? images.group(Number(parts[0]), pixelRatio)
      : images.place({ symbol, count: Number(count), confidence }, pixelRatio);
  map.addImage(id, image, { pixelRatio });
}

const markerLayer: SymbolLayerSpecification = {
  id: LAYER,
  type: "symbol",
  source: LAYER,
  layout: {
    // Names of the images that addImage draws on demand
    "icon-image": [
      "case",
      isGroup,
      ["concat", "gruppe:", ["get", "count"]],
      [
        "concat",
        "ort:",
        ["get", "symbol"],
        ":",
        ["get", "count"],
        ":",
        ["get", "confidence"],
      ],
    ],
    // The tip of a pin points at the place; a group sits on its centre.
    "icon-anchor": ["case", isGroup, "center", "bottom"],
    "icon-allow-overlap": true,
  },
};

/** Unschärfe-Radius (FR-14): ein weicher Kreis um die Spitze eines umstrittenen Orts. */
function blurLayer(source: string, color: string): CircleLayerSpecification {
  return {
    id: `${source}-unschaerfe`,
    type: "circle",
    source,
    filter: ["==", ["get", "confidence"], "disputed"],
    paint: {
      "circle-radius": 22,
      "circle-color": color,
      "circle-opacity": 0.45,
      "circle-blur": 1,
    },
  };
}

function markerAt(map: MapLibreMap, point: Point) {
  const near: [PointLike, PointLike] = [
    [point.x - REACH, point.y - REACH],
    [point.x + REACH, point.y + REACH],
  ];
  // A marker right under the finger wins over one that is merely near.
  return [point, near].flatMap((area) =>
    map.queryRenderedFeatures(area, { layers: [CHOSEN, LAYER] }),
  )[0];
}

/** Zoomt so, dass alle Orte der Gruppe über dem Sheet zu sehen sind. */
async function showGroup(map: MapLibreMap, groupId: number, below: number) {
  const source = map.getSource<GeoJSONSource>(LAYER)!;
  const bounds = new LngLatBounds();
  for (const { geometry } of await source.getClusterLeaves(
    groupId,
    Infinity,
    0,
  )) {
    if (geometry.type === "Point")
      bounds.extend([geometry.coordinates[0], geometry.coordinates[1]]);
  }
  const margin = 2 * REACH;
  const padding = {
    top: margin,
    right: margin,
    bottom: margin + below,
    left: margin,
  };
  map.fitBounds(bounds, { padding });
}

function select(
  map: MapLibreMap,
  { point }: MapMouseEvent,
  options: MarkerOptions,
) {
  const marker = markerAt(map, point);
  if (!marker) return;
  const { cluster_id, id } = marker.properties;
  if (cluster_id === undefined) return options.onSelect(id);
  void showGroup(map, cluster_id, options.coveredBottom());
}

function points(places: PlaceMarker[]): GeoJSONSourceSpecification["data"] {
  return {
    type: "FeatureCollection",
    features: places.map(({ lon, lat, ...properties }) => ({
      type: "Feature",
      properties,
      geometry: { type: "Point", coordinates: [lon, lat] },
    })),
  };
}

/** Zeigt den gewählten Ort als eigenen Marker über allen Gruppen, ohne Ort keinen. */
export function showChosen(map: MapLibreMap, place?: PlaceMarker) {
  map.getSource<GeoJSONSource>(CHOSEN)?.setData(points(place ? [place] : []));
}

/** Marker und Gruppen naher Orte (FR-12): Gruppe antippen zoomt, Ort antippen wählt ihn. */
export function addMarkers(
  map: MapLibreMap,
  places: PlaceMarker[],
  options: MarkerOptions,
) {
  map.setMissingStyleImageResolver((id) => addImage(map, id, options.images));
  map.addSource(LAYER, {
    type: "geojson",
    data: points(places),
    cluster: true,
    // Groups form on whole zoom levels, so on screen the radius grows up to twice
    // this between two levels. 25 px keeps Babylon, Egypt and Sinai apart from
    // the Levant in the start view (#16).
    clusterRadius: 25,
    // A group shows how many events lie in it, like the badge of a place (#17).
    clusterProperties: { count: ["+", ["get", "count"]] },
  });
  const color = getComputedStyle(map.getContainer())
    .getPropertyValue("--marker")
    .trim();
  map.addLayer(blurLayer(LAYER, color));
  map.addLayer(markerLayer);
  map.addSource(CHOSEN, { type: "geojson", data: points([]) });
  map.addLayer(blurLayer(CHOSEN, color));
  map.addLayer({ ...markerLayer, id: CHOSEN, source: CHOSEN });
  map.on("click", (event) => select(map, event, options));
}
