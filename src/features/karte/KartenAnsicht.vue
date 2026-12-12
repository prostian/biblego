<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from "vue";
import { loadBasePackage } from "../../data/grundpaket";
import { type BibleMap, createMap } from "../../map/karte";
import { texts } from "../../ui/texte";
import { markerImages } from "./markerbild";
import { placeMarkers } from "./ortsmarker";

const props = defineProps<{
  /** Measures what covers the map from below right now, e.g. the sheet, in px. */
  coveredBottom: () => number;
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
