<script setup lang="ts">
import { ref, useTemplateRef } from "vue";
import { type EventSummary, loadBasePackage } from "../data/grundpaket";
import { EreignisDetail } from "../features/detail";
import {
  eventsAt,
  KartenAnsicht,
  KartenLegende,
  KartenQuellen,
  OrtsListe,
} from "../features/karte";
import BottomSheet from "../ui/BottomSheet.vue";
import WebglHinweis from "./WebglHinweis.vue";

// Only checks that WebGL2 exists: creating a context here would block the main
// thread on startup (#82). A context that cannot be created is reported by the map.
const mapFailed = ref(!("WebGL2RenderingContext" in window));

// The start view fits into the map above the collapsed sheet (#16). Vue sets
// template refs before mounted hooks, so the sheet is there when the map starts.
const sheet = useTemplateRef<InstanceType<typeof BottomSheet>>("sheet");
const sheetHeight = () => sheet.value?.$el.offsetHeight ?? 0;
const map = useTemplateRef<InstanceType<typeof KartenAnsicht>>("map");

// Until #20 puts them into the URL as /ort/<id> and /ereignis/<id>, the chosen
// place and event live here.
const place = ref<string>();
const event = ref<EventSummary>();
// Several events at the place of the event: back leads to their list.
const listed = ref(false);
// The list returns to the event that was opened from it.
const viewed = ref<string>();

/** One event opens its detail, several open the list (FR-12). */
async function showPlace(placeId: string) {
  const here = eventsAt(placeId, await loadBasePackage());
  if (here.length === 1) return showEvent(here[0]);
  place.value = placeId;
  event.value = undefined;
  await sheet.value?.open();
}

/** Opens the detail and pans the place above the sheet (FR-13). */
async function showEvent(chosen: EventSummary) {
  listed.value = eventsAt(chosen.place, await loadBasePackage()).length > 1;
  place.value = chosen.place;
  event.value = chosen;
  viewed.value = chosen.id;
  await sheet.value?.open();
  map.value?.focus(chosen.place);
}

function close() {
  place.value = undefined;
  event.value = undefined;
}

/** The legend is the sheet's start content; the info button leads there (#19). */
async function showLegend() {
  close();
  await sheet.value?.open();
}
</script>

<template>
  <WebglHinweis v-if="mapFailed" />
  <template v-else>
    <KartenAnsicht
      ref="map"
      :covered-bottom="sheetHeight"
      :chosen="place"
      @failed="mapFailed = true"
      @select="showPlace"
    />
    <BottomSheet ref="sheet">
      <template #kopf>
        <KartenQuellen @legend="showLegend" />
      </template>
      <EreignisDetail
        v-if="event"
        :key="event.id"
        :event="event"
        :listed="listed"
        @close="close"
        @list="event = undefined"
        @select="showEvent"
      />
      <OrtsListe
        v-else-if="place"
        :key="place"
        :place-id="place"
        :selected="viewed"
        @close="close"
        @select="showEvent"
      />
      <KartenLegende v-else />
    </BottomSheet>
  </template>
</template>
