<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from "vue";
import { createMap } from "../../map/karte";
import { texts } from "../../ui/texte";

const props = defineProps<{
  /** Measures what covers the map from below when the map is created, in px. */
  coveredBottom: () => number;
}>();
const emit = defineEmits<{ failed: [] }>();
const container = useTemplateRef<HTMLElement>("container");
let removeMap: (() => void) | undefined;

onMounted(() => {
  try {
    removeMap = createMap(container.value!, {
      title: texts.mapTitle,
      coveredBottom: props.coveredBottom(),
    });
  } catch {
    emit("failed");
  }
});
onBeforeUnmount(() => removeMap?.());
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
