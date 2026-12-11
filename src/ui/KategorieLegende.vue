<script setup lang="ts">
import {
  type Category,
  categorySymbols,
  pinPath,
  symbolInPin,
} from "./symbole";
import { texts } from "./texte";

const categories = Object.keys(categorySymbols) as Category[];
</script>

<template>
  <ul class="legende">
    <li v-for="category in categories" :key="category">
      <svg viewBox="-20 -33 40 36" aria-hidden="true">
        <path class="pin" :d="pinPath" />
        <path
          class="symbol"
          :d="categorySymbols[category]"
          :transform="symbolInPin"
        />
      </svg>
      {{ texts.categories[category] }}
    </li>
  </ul>
</template>

<style scoped>
.legende {
  margin: 0;
  padding: 0;
  list-style: none;
}
li {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 36px;
}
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
