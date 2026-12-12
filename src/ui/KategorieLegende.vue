<script setup lang="ts">
import KategorieMarker from "./KategorieMarker.vue";
import { type Category, categorySymbols } from "./symbole";
import { texts } from "./texte";

const categories = Object.keys(categorySymbols) as Category[];
</script>

<template>
  <ul class="legende">
    <li v-for="category in categories" :key="category">
      <KategorieMarker :category />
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
</style>
