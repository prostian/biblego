<script setup lang="ts">
import {
  type Category,
  categorySymbols,
  pinPath,
  symbolInPin,
} from "./symbole";

defineProps<{ category: Category }>();
</script>

<template>
  <svg viewBox="-20 -33 40 36" aria-hidden="true">
    <path class="pin" :d="pinPath" />
    <path
      class="symbol"
      :d="categorySymbols[category]"
      :transform="symbolInPin"
    />
  </svg>
</template>

<style scoped>
svg {
  flex: none;
  width: 40px;
  height: 36px;
}
.pin {
  fill: var(--marker);
  stroke: #fff;
  stroke-width: 1.5;
}
.symbol {
  fill: none;
  stroke: #fff;
  stroke-width: 2.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
