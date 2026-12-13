<script setup lang="ts">
import { computed, ref, shallowRef, useTemplateRef, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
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
import LinkHinweis from "./LinkHinweis.vue";
import WebglHinweis from "./WebglHinweis.vue";

// Only checks that WebGL2 exists: creating a context here would block the main
// thread on startup (#82). A context that cannot be created is reported by the map.
const mapFailed = ref(!("WebGL2RenderingContext" in window));

// The start view fits into the map above the collapsed sheet (#16). Vue sets
// template refs before mounted hooks, so the sheet is there when the map starts.
const sheet = useTemplateRef<InstanceType<typeof BottomSheet>>("sheet");
const sheetHeight = () => sheet.value?.$el.offsetHeight ?? 0;
const map = useTemplateRef<InstanceType<typeof KartenAnsicht>>("map");

// The URL holds the chosen place or event (#20, ADR 0001).
const route = useRoute();
const router = useRouter();
const event = shallowRef<EventSummary>();
const place = computed(() =>
  route.name === "ort" ? String(route.params.id) : event.value?.place,
);
// Several events at the place of the event: back leads to their list.
const listed = ref(false);
// The list returns to the event that was opened from it.
const viewed = ref<string>();

async function findEvent(id: string) {
  const base = await loadBasePackage();
  const found = base.events.find((candidate) => candidate.id === id)!;
  listed.value = eventsAt(found.place, base).length > 1;
  event.value = found;
}

/** Opens list, detail or legend as the URL says, or closes the sheet (#20). */
async function follow() {
  if (route.name === "ereignis") await findEvent(String(route.params.id));
  else event.value = undefined;
  if (route.name === "start") return sheet.value?.close();
  await sheet.value?.open();
  if (!event.value) return;
  viewed.value = event.value.id;
  // Pans the place above the sheet (FR-13).
  map.value?.focus(event.value.place);
}
watch([() => route.name, () => route.params.id], follow);

/** Keeps the map position (#karte=…) when the view changes. */
const at = (path: string) => ({ path, hash: location.hash });

/** Goes back if that leads to `path`, otherwise there without a new step. */
function returnTo(path: string) {
  // Without a step the router saw, the start view lies below (router.ts).
  const back: string = history.state.back ?? "/";
  if (back.split("#")[0] === path) router.back();
  else void router.replace(at(path));
}

/**
 * A place with a single event opens it directly (FR-12, router.ts). Opens the
 * sheet also when the URL already shows the place, e.g. after swiping it shut.
 */
async function showPlace(placeId: string) {
  await router.push(at(`/ort/${placeId}`));
  await sheet.value?.open();
}
const showEvent = ({ id }: EventSummary) => router.push(at(`/ereignis/${id}`));
// Vor/Zurück step through the events without piling up history.
const stepTo = ({ id }: EventSummary) => router.replace(at(`/ereignis/${id}`));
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
        <KartenQuellen @legend="router.push(at('/legende'))" />
      </template>
      <EreignisDetail
        v-if="event"
        :key="event.id"
        :event="event"
        :listed="listed"
        @close="returnTo('/')"
        @list="returnTo(`/ort/${event.place}`)"
        @select="stepTo"
      />
      <OrtsListe
        v-else-if="route.name === 'ort'"
        :key="place"
        :place-id="place!"
        :selected="viewed"
        @close="returnTo('/')"
        @select="showEvent"
      />
      <KartenLegende v-else />
    </BottomSheet>
    <LinkHinweis v-if="'unbekannt' in route.query" />
  </template>
</template>
