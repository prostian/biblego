import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { Protocol } from "pmtiles";
import { createStyle } from "./stil";

// MapLibre 6 loads its worker as a separate file; Vite has to hand over its URL.
maplibregl.setWorkerUrl(workerUrl);
maplibregl.addProtocol("pmtiles", new Protocol().tile);

/**
 * Creates the map in the container and returns the function that removes it.
 * Throws if the browser cannot create a WebGL2 context, e.g. with hardware acceleration off.
 */
export function createMap(container: HTMLElement, title: string): () => void {
  const map = new maplibregl.Map({
    container,
    style: createStyle(getComputedStyle(container)),
    // Start view (FR-11): Mediterranean to Mesopotamia. On a phone in portrait
    // maxBounds limits the zoom, so the Levant stays in the middle (#16).
    bounds: [
      [22, 28],
      [48, 40],
    ],
    // Extent of the map files (scripts/karten.sh); beyond it the map would be empty.
    maxBounds: [
      [-10, 12],
      [64, 48],
    ],
    // The app shows mapCredits next to the map instead (FR-11).
    attributionControl: false,
    locale: { "Map.Title": title },
  });
  return () => map.remove();
}
