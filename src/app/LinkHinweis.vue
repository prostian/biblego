<script setup lang="ts">
import { texts } from "../ui/texte";
</script>

<template>
  <p class="hinweis" role="status">{{ texts.unknownLink }}</p>
</template>

<style scoped>
/* Above the map, clear of the notch; gone with the next view (#20). */
.hinweis {
  position: fixed;
  top: calc(var(--space-2) + env(safe-area-inset-top));
  right: calc(var(--space-2) + env(safe-area-inset-right));
  left: calc(var(--space-2) + env(safe-area-inset-left));
  margin: 0;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--ink-muted);
  border-radius: var(--radius);
  background: var(--panel);
  color: var(--ink);
}
</style>
