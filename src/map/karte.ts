import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { Protocol } from "pmtiles";
import {
  addMarkers,
  type MarkerOptions,
  type PlaceMarker,
  showChosen,
} from "./marker";
import { createStyle } from "./stil";

// MapLibre 6 loads its worker as a separate file; Vite has to hand over its URL.
maplibregl.setWorkerUrl(workerUrl);
maplibregl.addProtocol("pmtiles", new Protocol().tile);
// Chrome fires hashchange on back only within one path: back to another view
// restores its map position (#karte=…) all the same (#20).
addEventListener("popstate", () =>
  dispatchEvent(new HashChangeEvent("hashchange")),
);

type MapOptions = MarkerOptions & { title: string };

// Further out, maxBounds stops the map from panning far enough south: Sinai or
// Bethlehem would stay under the half-open sheet. 5.5 leaves room down to 24° N
// even on screens 1024 px high (#18).
const FOCUS_ZOOM = 5.5;

/**
 * Pans the point into the middle of the map above the sheet (FR-13). Any touch
 * on the map stops the animation; with prefers-reduced-motion MapLibre jumps.
 */
function panAboveSheet(
  map: maplibregl.Map,
  center: [number, number],
  coveredBottom: number,
) {
  map.easeTo({
    center,
    zoom: Math.max(map.getZoom(), FOCUS_ZOOM),
    offset: [0, -coveredBottom / 2],
  });
}

export interface BibleMap {
  /** Shows the places once the map has loaded. */
  showPlaces(places: PlaceMarker[]): void;
  /** Pans until the point is in the middle of the map above the sheet, zooming in if needed. */
  focus(lon: number, lat: number): void;
  /** Shows the chosen place even inside a group; without a place none. */
  showChosen(place?: PlaceMarker): void;
  remove(): void;
}

/**
 * Creates the map in the container.
 * Throws if the browser cannot create a WebGL2 context, e.g. with hardware acceleration off.
 */
export function createMap(
  container: HTMLElement,
  { title, ...markers }: MapOptions,
): BibleMap {
  const map = new maplibregl.Map({
    container,
    style: createStyle(getComputedStyle(container)),
    // Start view (FR-11, #16): Israel and the eastern Mediterranean in the middle
    // of the map above the sheet; Egypt, Asia Minor and Mesopotamia stay visible.
    // 18° wide, so tall phones do not reach the zoom limit set by maxBounds.
    bounds: [
      [27, 24],
      [45, 41],
    ],
    fitBoundsOptions: {
      padding: { top: 0, right: 0, bottom: markers.coveredBottom(), left: 0 },
    },
    // Extent of the map files (scripts/karten.sh); beyond it the map would be empty.
    maxBounds: [
      [-10, 12],
      [64, 48],
    ],
    // The app shows mapCredits next to the map instead (FR-11).
    attributionControl: false,
    // Zoom and centre in the URL, e.g. #karte=7/31.78/35.23: reload and back
    // restore the view; without it the bounds above apply (#20).
    hash: "karte",
    locale: { "Map.Title": title },
  });
  const loaded = map.once("load");
  return {
    showPlaces: (places) =>
      void loaded.then(() => addMarkers(map, places, markers)),
    focus: (lon, lat) =>
      panAboveSheet(map, [lon, lat], markers.coveredBottom()),
    showChosen: (place) => void loaded.then(() => showChosen(map, place)),
    remove: () => map.remove(),
  };
}
