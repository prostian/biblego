<script setup lang="ts">
import { ref, useTemplateRef } from "vue";
import { KartenAnsicht, KartenQuellen, OrtsListe } from "../features/karte";
import BottomSheet from "../ui/BottomSheet.vue";
import KategorieLegende from "../ui/KategorieLegende.vue";
import { texts } from "../ui/texte";
import WebglHinweis from "./WebglHinweis.vue";

// Only checks that WebGL2 exists: creating a context here would block the main
// thread on startup (#82). A context that cannot be created is reported by the map.
const mapFailed = ref(!("WebGL2RenderingContext" in window));

// The start view fits into the map above the collapsed sheet (#16). Vue sets
// template refs before mounted hooks, so the sheet is there when the map starts.
const sheet = useTemplateRef<InstanceType<typeof BottomSheet>>("sheet");
const sheetHeight = () => sheet.value?.$el.offsetHeight ?? 0;

// Until #20 puts it into the URL as /ort/<id>, the chosen place lives here (#17).
const place = ref<string>();
function showPlace(placeId: string) {
  place.value = placeId;
  sheet.value?.open();
}
</script>

<template>
  <WebglHinweis v-if="mapFailed" />
  <template v-else>
    <KartenAnsicht
      :covered-bottom="sheetHeight"
      @failed="mapFailed = true"
      @select="showPlace"
    />
    <BottomSheet ref="sheet">
      <template #kopf>
        <KartenQuellen />
      </template>
      <OrtsListe
        v-if="place"
        :key="place"
        :place-id="place"
        @close="place = undefined"
      />
      <template v-else>
        <h2>{{ texts.legend }}</h2>
        <KategorieLegende />
      </template>
    </BottomSheet>
  </template>
</template>
