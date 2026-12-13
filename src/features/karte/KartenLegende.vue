<script setup lang="ts">
import { mapCredits } from "../../map/stil";
import KategorieLegende from "../../ui/KategorieLegende.vue";
import { pinPath } from "../../ui/symbole";
import { texts } from "../../ui/texte";

/** Lage wie auf der Karte (markerbild.ts, marker.ts), in Originalgröße (FR-14). */
const levels = ["secure", "probable", "disputed"];
</script>

<template>
  <h2>{{ texts.legend.title }}</h2>
  <KategorieLegende />
  <h3>{{ texts.legend.place }}</h3>
  <ul class="lage">
    <li v-for="level in levels" :key="level" :class="level">
      <svg viewBox="-20 -33 40 36" aria-hidden="true">
        <template v-if="level === 'disputed'">
          <defs>
            <radialGradient id="unschaerfe">
              <stop offset="0" class="mitte" />
              <stop offset="1" class="rand" />
            </radialGradient>
          </defs>
          <circle r="22" fill="url(#unschaerfe)" />
        </template>
        <path :class="{ hohl: level !== 'secure' }" :d="pinPath" />
      </svg>
      {{ texts.detail.confidence[level] }}
    </li>
    <li class="ohne">{{ texts.legend.unknown }}</li>
  </ul>
  <h3>{{ texts.mapCredits }}</h3>
  <ul class="quellen">
    <li v-for="credit in mapCredits" :key="credit.text">
      <a :href="credit.url">{{ credit.text }}</a>
    </li>
  </ul>
</template>

<style scoped>
h3 {
  margin: var(--space-4) 0 var(--space-1);
  font-size: 1.0625rem;
}
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
.lage li {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 36px;
}
.lage .ohne {
  padding-left: calc(40px + var(--space-3));
}
/* The blur reaches 22 px below the tip, beyond the icon, as on the map. */
.lage .disputed {
  margin-bottom: var(--space-4);
}
svg {
  flex: none;
  width: 40px;
  height: 36px;
  overflow: visible;
}
path {
  fill: var(--marker);
  stroke: #fff;
  stroke-width: 1.5;
}
.hohl {
  fill: var(--panel);
  stroke: var(--marker);
}
.mitte,
.rand {
  stop-color: var(--marker);
}
.mitte {
  stop-opacity: 0.45;
}
.rand {
  stop-opacity: 0;
}
.quellen {
  margin-bottom: var(--space-4);
  font-size: 0.875rem;
  color: var(--ink-muted);
}
.quellen a {
  display: flex;
  align-items: center;
  min-height: var(--touch);
  color: inherit;
}
</style>
