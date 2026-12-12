<script setup lang="ts">
import { ref } from "vue";
import { mapCredits } from "../../map/stil";
import { texts } from "../../ui/texte";

// One line next to the map, full text on request (FR-11, OSMF attribution guidelines).
const open = ref(false);
</script>

<template>
  <div class="quellen">
    <ul id="kartenquellen" :class="{ offen: open }">
      <li v-for="credit in mapCredits" :key="credit.text">
        <a :href="credit.url">{{ credit.text }}</a>
      </li>
    </ul>
    <button
      type="button"
      :aria-label="texts.mapCredits"
      :aria-expanded="open"
      aria-controls="kartenquellen"
      @click="open = !open"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5" />
        <path d="M12 11v6M12 7.5v.01" />
      </svg>
    </button>
  </div>
</template>

<style scoped>
.quellen {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--ink-muted);
  font-size: 0.875rem;
}

ul {
  flex: 1;
  min-width: 0;
  margin: 0;
  padding: 0;
  list-style: none;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.offen {
  white-space: normal;
}

li {
  display: inline;
}

li + li::before {
  content: " · ";
}

a {
  color: inherit;
}

button {
  flex: none;
  width: var(--touch);
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
}

svg {
  width: 24px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
}

path {
  stroke-width: 2;
}
</style>
