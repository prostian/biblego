<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef } from "vue";
import {
  type BasePackage,
  type EventSummary,
  loadBasePackage,
} from "../../data/grundpaket";
import KategorieMarker from "../../ui/KategorieMarker.vue";
import type { Category } from "../../ui/symbole";
import { texts } from "../../ui/texte";
import { groupByBook } from "./listengruppen";
import { eventsAt, placesAt } from "./ortsmarker";

/** Auswahlliste eines Orts mit mehreren Ereignissen (FR-12), chronologisch. */
const props = defineProps<{
  placeId: string;
  /** Event opened from this list before; the list returns to it (FR-13). */
  selected?: string;
}>();
const emit = defineEmits<{ close: []; select: [event: EventSummary] }>();

const data = ref<BasePackage>();
// Places with the same coordinates share one marker and so one list.
const places = computed(() =>
  placesAt(props.placeId, data.value?.places ?? []),
);
const events = computed(() =>
  data.value ? eventsAt(props.placeId, data.value) : [],
);
const groups = computed(() => groupByBook(events.value));

const root = useTemplateRef<HTMLElement>("root");
const entryId = (id: string) => `eintrag-${id}`;
// A new place starts at the top of its list, not where the last one was left;
// back from an event, the list shows that event's entry.
onMounted(async () => {
  data.value = await loadBasePackage();
  await nextTick();
  const entry = document.getElementById(entryId(props.selected ?? ""));
  if (entry) entry.scrollIntoView({ block: "center" });
  else root.value?.scrollIntoView();
});

const jumpTo = (index: number) =>
  document.getElementById(`gruppe-${index}`)?.scrollIntoView();
</script>

<template>
  <article ref="root" class="ortsliste">
    <header v-if="places.length > 0">
      <div>
        <h2>{{ places.map(({ name }) => name).join(" · ") }}</h2>
        <p>{{ texts.placeList.events(events.length) }}</p>
      </div>
      <button
        type="button"
        :aria-label="texts.placeList.close"
        @click="emit('close')"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6L18 18M18 6L6 18" />
        </svg>
      </button>
    </header>
    <nav
      v-if="data && groups.length > 1"
      class="sprungmarken"
      :aria-label="texts.placeList.jump"
    >
      <button
        v-for="(group, index) in groups"
        :key="index"
        type="button"
        @click="jumpTo(index)"
      >
        {{ data.books[group.book!].abbr }}
      </button>
    </nav>
    <section v-for="(group, index) in groups" :key="index">
      <h3 v-if="data && group.book" :id="`gruppe-${index}`">
        {{ data.books[group.book].name }}
      </h3>
      <ul>
        <li v-for="event in group.events" :key="event.id">
          <button
            :id="entryId(event.id)"
            type="button"
            @click="emit('select', event)"
          >
            <KategorieMarker :category="event.category as Category" />
            <span>
              <span class="titel">{{ event.title }}</span>
              <span class="angabe">{{ event.ref }} · {{ event.time }}</span>
            </span>
          </button>
        </li>
      </ul>
    </section>
  </article>
</template>

<style scoped>
header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2);
}
h2,
p {
  margin: 0;
}
p,
.angabe {
  font-size: 0.875rem;
  color: var(--ink-muted);
}
header button {
  flex: none;
  width: var(--touch);
  padding: 0;
  border: 0;
  background: none;
}
header svg {
  width: 24px;
  height: 24px;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}
/* Die Sprungmarken bleiben beim Scrollen oben stehen. */
.sprungmarken {
  position: sticky;
  top: 0;
  display: flex;
  gap: var(--space-2);
  overflow-x: auto;
  padding-block: var(--space-2);
  background: var(--panel);
}
.sprungmarken button {
  flex: none;
  min-width: var(--touch);
  padding-inline: var(--space-3);
}
h3 {
  margin: var(--space-4) 0 0;
  font-size: 1.0625rem;
  scroll-margin-top: calc(var(--touch) + 2 * var(--space-2));
}
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
li button {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  padding: var(--space-2) 0;
  border: 0;
  background: none;
  text-align: start;
}
.titel,
.angabe {
  display: block;
}
</style>
