<script setup lang="ts">
import type { EventDetail } from "../../data/detailpaket";
import { texts } from "../../ui/texte";

/** Schlüsselvers als Text, darunter die ganze Erzählung (FR-42). Kein Aufklappen. */
defineProps<Pick<EventDetail, "verse" | "refs">>();
</script>

<template>
  <figure>
    <blockquote>{{ texts.detail.quoted(verse.text) }}</blockquote>
    <figcaption>
      {{ verse.ref }} ({{ verse.translation }})<br />
      {{ texts.detail.wholeStory }}
      <template v-for="(ref, index) in refs" :key="ref">
        <template v-if="index > 0"> · </template>
        <span class="stelle">{{ ref }}</span>
      </template>
    </figcaption>
  </figure>
</template>

<style scoped>
figure {
  margin: var(--space-2) 0 0;
}
blockquote {
  margin: 0;
  font: 1.0625rem/1.5 var(--font-serif);
}
/* Unter 360 px passen die längsten Verse sonst nicht ins halb offene Sheet (#18). */
@media (max-width: 22.49rem) {
  blockquote {
    font-size: 1rem;
    line-height: 1.4;
  }
}
figcaption {
  margin-top: var(--space-1);
  font-size: 0.875rem;
  color: var(--ink-muted);
}
/* Eine Stelle bricht nicht um, damit „2. Samuel 5,6–10“ zusammenbleibt. */
.stelle {
  white-space: nowrap;
}
</style>
