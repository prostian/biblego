import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { Protocol } from "pmtiles";
import { createStyle } from "./stil";

// MapLibre 6 loads its worker as a separate file; Vite has to hand over its URL.
maplibregl.setWorkerUrl(workerUrl);
maplibregl.addProtocol("pmtiles", new Protocol().tile);

type MapOptions = {
  title: string;
  /** Height in px that covers the map from below at the start, e.g. the sheet. */
  coveredBottom: number;
};

/**
 * Creates the map in the container and returns the function that removes it.
 * Throws if the browser cannot create a WebGL2 context, e.g. with hardware acceleration off.
 */
export function createMap(
  container: HTMLElement,
  { title, coveredBottom }: MapOptions,
): () => void {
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
      padding: { top: 0, right: 0, bottom: coveredBottom, left: 0 },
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
  return () => map.remove();
}
