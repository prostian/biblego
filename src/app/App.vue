<script setup lang="ts">
import { ref } from "vue";
import { KartenAnsicht } from "../features/karte";
import WebglHinweis from "./WebglHinweis.vue";

// Only checks that WebGL2 exists: creating a context here would block the main
// thread on startup (#82). A context that cannot be created is reported by the map.
const mapFailed = ref(!("WebGL2RenderingContext" in window));
</script>

<template>
  <WebglHinweis v-if="mapFailed" />
  <KartenAnsicht v-else @failed="mapFailed = true" />
</template>
