<script setup lang="ts">
import type { EventDetail } from "../../data/detailpaket";
import { texts } from "../../ui/texte";

/** Zusammenfassung, Ort, Zeit mit Grundlage, Erzählstrang und Belege (FR-13). */
defineProps<{ detail: EventDetail; time: string; placeName?: string }>();
</script>

<template>
  <p v-if="detail.summary">{{ detail.summary }}</p>
  <dl>
    <template v-if="placeName">
      <dt>{{ texts.detail.place }}</dt>
      <dd>
        {{ placeName }}
        <template v-if="detail.confidence">
          · {{ texts.detail.confidence[detail.confidence] }}
        </template>
      </dd>
    </template>
    <dt>{{ texts.detail.time }}</dt>
    <dd>
      {{ time }}
      <span v-if="detail.sources.date.length > 0" class="grundlage">
        {{ texts.detail.basis }} {{ detail.sources.date.join("; ") }}
      </span>
    </dd>
    <template v-if="detail.story">
      <dt>{{ texts.detail.story }}</dt>
      <dd>
        {{
          texts.detail.position(
            detail.story.title,
            detail.story.position,
            detail.story.count,
          )
        }}
      </dd>
    </template>
  </dl>
  <details v-if="detail.sources.place.length + detail.sources.date.length > 0">
    <summary>{{ texts.detail.sources }}</summary>
    <template v-if="detail.sources.place.length > 0">
      <h3>{{ texts.detail.placeSources }}</h3>
      <ul>
        <li v-for="line in detail.sources.place" :key="line">{{ line }}</li>
      </ul>
    </template>
    <template v-if="detail.sources.date.length > 0">
      <h3>{{ texts.detail.dateSources }}</h3>
      <ul>
        <li v-for="line in detail.sources.date" :key="line">{{ line }}</li>
      </ul>
    </template>
  </details>
</template>

<style scoped>
p {
  margin: var(--space-3) 0 0;
}
dl {
  margin: var(--space-3) 0 0;
}
dt {
  font-size: 0.875rem;
  color: var(--ink-muted);
}
dd {
  margin: 0 0 var(--space-2);
}
.grundlage {
  display: block;
  font-size: 0.875rem;
  color: var(--ink-muted);
}
details {
  margin-bottom: var(--space-4);
}
/* Zeilenhöhe statt Höhe: So bleibt der Aufklapp-Pfeil des Browsers, und das
   Antippen trifft auf 44 px (NFR-08). */
summary {
  line-height: var(--touch);
  font-family: var(--font-serif);
  font-weight: 600;
  cursor: pointer;
}
h3 {
  margin: var(--space-2) 0 0;
  font-size: 1rem;
}
ul {
  margin: 0;
  padding-left: var(--space-4);
  font-size: 0.875rem;
}
</style>
