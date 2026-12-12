<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from "vue";
import { createMap } from "../../map/karte";
import { texts } from "../../ui/texte";

const emit = defineEmits<{ failed: [] }>();
const container = useTemplateRef<HTMLElement>("container");
let removeMap: (() => void) | undefined;

onMounted(() => {
  try {
    removeMap = createMap(container.value!, texts.mapTitle);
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
  /* MapLibre setzt 12px; in rem folgt die Namensnennung der Systemschrift (NFR-08). */
  font: 0.75rem/1.6 var(--font-ui);
}
</style>
