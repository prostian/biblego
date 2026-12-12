<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from "vue";
import { loadBasePackage } from "../../data/grundpaket";
import { type BibleMap, createMap } from "../../map/karte";
import { texts } from "../../ui/texte";
import { markerImages } from "./markerbild";
import { placeMarkers, placesAt } from "./ortsmarker";

const props = defineProps<{
  /** Measures what covers the map from below right now, e.g. the sheet, in px. */
  coveredBottom: () => number;
  /** Place of the open list or detail, shown even inside a group (#18). */
  chosen?: string;
}>();
const emit = defineEmits<{ failed: []; select: [placeId: string] }>();
const container = useTemplateRef<HTMLElement>("container");
let map: BibleMap | undefined;

onMounted(async () => {
  try {
    map = createMap(container.value!, {
      title: texts.mapTitle,
      coveredBottom: props.coveredBottom,
      images: markerImages(getComputedStyle(container.value!)),
      onSelect: (placeId) => emit("select", placeId),
    });
  } catch {
    return emit("failed");
  }
  map.showPlaces(placeMarkers(await loadBasePackage()));
});
onBeforeUnmount(() => map?.remove());

watch(
  () => props.chosen,
  async (placeId) => {
    const { places, events } = await loadBasePackage();
    const spot = placesAt(placeId ?? "", places);
    map?.showChosen(placeMarkers({ places: spot, events })[0]);
  },
);

defineExpose({
  /** Pans to the place, e.g. when its event opens (FR-13). */
  async focus(placeId: string) {
    const { places } = await loadBasePackage();
    const place = places.find(({ id }) => id === placeId);
    if (place) map?.focus(place.lon, place.lat);
  },
});
</script>

<template>
  <div ref="container" class="karte" />
</template>

<style scoped>
.karte {
  position: fixed;
  inset: 0;
}
</style>
