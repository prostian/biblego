import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { Protocol } from "pmtiles";
import { addMarkers, type MarkerOptions, type PlaceMarker } from "./marker";
import { createStyle } from "./stil";

// MapLibre 6 loads its worker as a separate file; Vite has to hand over its URL.
maplibregl.setWorkerUrl(workerUrl);
maplibregl.addProtocol("pmtiles", new Protocol().tile);

type MapOptions = MarkerOptions & { title: string };

export interface BibleMap {
  /** Shows the places once the map has loaded. */
  showPlaces(places: PlaceMarker[]): void;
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
    locale: { "Map.Title": title },
  });
  const loaded = map.once("load");
  return {
    showPlaces: (places) =>
      void loaded.then(() => addMarkers(map, places, markers)),
    remove: () => map.remove(),
  };
}
