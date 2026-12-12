<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef } from "vue";
import { type EventDetail, loadDetails } from "../../data/detailpaket";
import {
  type BasePackage,
  type EventSummary,
  loadBasePackage,
} from "../../data/grundpaket";
import { texts } from "../../ui/texte";
import BibelText from "./BibelText.vue";
import EreignisAngaben from "./EreignisAngaben.vue";

/** Detailansicht eines Ereignisses im Sheet (FR-13). */
const props = defineProps<{
  event: EventSummary;
  /** Several events share its place: back leads to their list, not to the start. */
  listed: boolean;
}>();
const emit = defineEmits<{
  close: [];
  list: [];
  select: [event: EventSummary];
}>();

const base = ref<BasePackage>();
const detail = ref<EventDetail>();
const root = useTemplateRef<HTMLElement>("root");
onMounted(async () => {
  // Each event starts at its top, also after Vor/Zurück.
  root.value?.scrollIntoView();
  base.value = await loadBasePackage();
  detail.value = (await loadDetails(props.event.book))[props.event.id];
});

// Vor/Zurück in the order of the base package: chronological, events with a place.
const neighbours = computed(() => {
  const events = base.value?.events ?? [];
  const index = events.findIndex(({ id }) => id === props.event.id);
  return { previous: events[index - 1], next: events[index + 1] };
});
const placeName = computed(
  () => base.value?.places.find(({ id }) => id === props.event.place)?.name,
);

function step(neighbour?: EventSummary) {
  if (neighbour) emit("select", neighbour);
}

const shared = ref("");
async function share() {
  // Opens this view once #20 reads the URL.
  const link = `${location.origin}/ereignis/${props.event.id}`;
  try {
    await navigator.clipboard.writeText(link);
    shared.value = texts.detail.copied;
  } catch {
    shared.value = texts.detail.notCopied(link);
  }
}
</script>

<template>
  <article ref="root">
    <header>
      <button
        v-if="listed"
        type="button"
        :aria-label="texts.detail.backToList"
        @click="emit('list')"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M19 12H5M11 6L5 12L11 18" />
        </svg>
      </button>
      <h2>{{ event.title }}</h2>
      <button
        v-if="!listed"
        type="button"
        :aria-label="texts.detail.close"
        @click="emit('close')"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6L18 18M18 6L6 18" />
        </svg>
      </button>
    </header>
    <template v-if="detail">
      <BibelText :verse="detail.verse" :refs="detail.refs" />
      <nav :aria-label="texts.detail.steps">
        <button
          type="button"
          :aria-label="texts.detail.previous"
          :disabled="!neighbours.previous"
          @click="step(neighbours.previous)"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 6L9 12L15 18" />
          </svg>
        </button>
        <button
          type="button"
          :aria-label="texts.detail.next"
          :disabled="!neighbours.next"
          @click="step(neighbours.next)"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 6L15 12L9 18" />
          </svg>
        </button>
        <button type="button" @click="share">{{ texts.detail.share }}</button>
      </nav>
      <p class="meldung" role="status">{{ shared }}</p>
      <EreignisAngaben
        :detail="detail"
        :time="event.time"
        :place-name="placeName"
      />
    </template>
  </article>
</template>

<style scoped>
header {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
}
h2 {
  flex: 1;
  margin: var(--space-2) 0 0;
}
header button {
  flex: none;
  width: var(--touch);
  padding: 0;
  border: 0;
  background: none;
}
svg {
  width: 24px;
  height: 24px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  vertical-align: middle;
}
nav {
  display: flex;
  gap: var(--space-2);
  margin-top: var(--space-3);
}
nav button {
  min-width: var(--touch);
  padding-inline: var(--space-3);
}
nav button:disabled {
  opacity: 0.4;
}
.meldung {
  margin: 0;
  font-size: 0.875rem;
  color: var(--ink-muted);
}
</style>
