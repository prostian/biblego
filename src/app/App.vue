<script setup lang="ts">
import { ref } from "vue";
import { KartenAnsicht, KartenQuellen } from "../features/karte";
import BottomSheet from "../ui/BottomSheet.vue";
import KategorieLegende from "../ui/KategorieLegende.vue";
import { texts } from "../ui/texte";
import WebglHinweis from "./WebglHinweis.vue";

// Only checks that WebGL2 exists: creating a context here would block the main
// thread on startup (#82). A context that cannot be created is reported by the map.
const mapFailed = ref(!("WebGL2RenderingContext" in window));
</script>

<template>
  <WebglHinweis v-if="mapFailed" />
  <template v-else>
    <KartenAnsicht @failed="mapFailed = true" />
    <BottomSheet>
      <template #kopf>
        <KartenQuellen />
      </template>
      <h2>{{ texts.legend }}</h2>
      <KategorieLegende />
    </BottomSheet>
  </template>
</template>
