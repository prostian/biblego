<script setup lang="ts">
import { type ComponentPublicInstance, ref, useTemplateRef } from "vue";
import { KartenAnsicht, KartenQuellen } from "../features/karte";
import BottomSheet from "../ui/BottomSheet.vue";
import KategorieLegende from "../ui/KategorieLegende.vue";
import { texts } from "../ui/texte";
import WebglHinweis from "./WebglHinweis.vue";

// Only checks that WebGL2 exists: creating a context here would block the main
// thread on startup (#82). A context that cannot be created is reported by the map.
const mapFailed = ref(!("WebGL2RenderingContext" in window));

// The start view fits into the map above the collapsed sheet (#16). Vue sets
// template refs before mounted hooks, so the sheet is there when the map starts.
const sheet = useTemplateRef<ComponentPublicInstance>("sheet");
const sheetHeight = () => sheet.value?.$el.offsetHeight ?? 0;
</script>

<template>
  <WebglHinweis v-if="mapFailed" />
  <template v-else>
    <KartenAnsicht :covered-bottom="sheetHeight" @failed="mapFailed = true" />
    <BottomSheet ref="sheet">
      <template #kopf>
        <KartenQuellen />
      </template>
      <h2>{{ texts.legend }}</h2>
      <KategorieLegende />
    </BottomSheet>
  </template>
</template>
