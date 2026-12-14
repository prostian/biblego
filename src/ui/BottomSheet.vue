<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from "vue";
import { texts } from "./texte";

/** Only the header, about half the screen, full height (FR-11). */
const stages = ["griff", "halb", "voll"] as const;
type Stage = (typeof stages)[number];

const stage = ref<Stage>("griff");
const body = useTemplateRef<HTMLElement>("body");
const dragHeight = ref<number>();
let drag: { startY: number; startHeight: number } | undefined;
// A drag must not count as a tap on the grip as well.
let dragged = false;

function nextStage() {
  stage.value = stages[(stages.indexOf(stage.value) + 1) % stages.length];
}

function onGripClick() {
  if (!dragged) nextStage();
  dragged = false;
}

function startDrag(event: PointerEvent) {
  drag = { startY: event.clientY, startHeight: body.value!.offsetHeight };
  dragged = false;
}

function moveDrag(event: PointerEvent) {
  if (!drag) return;
  const distance = drag.startY - event.clientY;
  // Small movements are taps; capturing only for real drags keeps the grip's click.
  if (!dragged && Math.abs(distance) < 8) return;
  if (!dragged) {
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
    dragged = true;
  }
  dragHeight.value = Math.max(0, drag.startHeight + distance);
}

function endDrag() {
  if (dragged && dragHeight.value !== undefined) {
    stage.value = nearestStage(dragHeight.value / window.innerHeight);
  }
  drag = undefined;
  dragHeight.value = undefined;
}

// Halfway between the heights of the stages: 0, 55 % and about 85 %.
function nearestStage(shareOfScreen: number): Stage {
  if (shareOfScreen < 0.25) return "griff";
  return shareOfScreen < 0.7 ? "halb" : "voll";
}

defineExpose({
  stage,
  /** Back to only the header, e.g. on back or close (#20). */
  close() {
    stage.value = "griff";
  },
  /**
   * Opens at least to half height, e.g. for the list of a place (FR-12), or to
   * the given stage, e.g. the one before the legend (#120).
   * Resolves once the sheet has its new height, so the map can pan to fit (FR-13).
   */
  async open(to?: Stage) {
    if (to) stage.value = to;
    else if (stage.value === "griff") stage.value = "halb";
    await nextTick();
    const growing = body.value!.getAnimations().map(({ finished }) => finished);
    await Promise.allSettled(growing);
  },
});
</script>

<template>
  <section
    class="sheet"
    :class="{ ziehen: dragHeight !== undefined }"
    :data-stage="stage"
  >
    <div
      class="kopf"
      @pointerdown="startDrag"
      @pointermove="moveDrag"
      @pointerup="endDrag"
      @pointercancel="endDrag"
    >
      <button
        type="button"
        class="griff"
        :aria-label="stage === 'voll' ? texts.sheet.shrink : texts.sheet.grow"
        @click="onGripClick"
      />
      <slot name="kopf" />
    </div>
    <div
      ref="body"
      class="inhalt"
      :inert="stage === 'griff'"
      :style="
        dragHeight === undefined ? undefined : { height: `${dragHeight}px` }
      "
    >
      <slot />
    </div>
  </section>
</template>

<style scoped>
.sheet {
  position: fixed;
  inset: auto 0 0;
  display: flex;
  flex-direction: column;
  max-height: calc(100dvh - var(--space-6));
  padding: 0 env(safe-area-inset-right) env(safe-area-inset-bottom)
    env(safe-area-inset-left);
  background: var(--panel);
  border-radius: var(--radius) var(--radius) 0 0;
  box-shadow: 0 -1px 4px rgb(42 38 33 / 0.25);
}

/* Breite Bildschirme und Querformat: das Sheet sitzt links, ganz geöffnet ist es die Seitenleiste. */
@media (min-width: 40rem) {
  .sheet {
    right: auto;
    width: min(24rem, 50%);
  }
}

.kopf {
  padding-inline: var(--space-4);
  /* Wischen bewegt das Sheet, nicht die Seite. */
  touch-action: none;
}

.griff {
  display: block;
  width: 100%;
  margin-bottom: var(--space-2);
  border: 0;
  background: none;
}

.griff::before {
  content: "";
  display: block;
  width: 36px;
  height: 4px;
  margin: auto;
  border-radius: 2px;
  background: var(--ink-muted);
}

.inhalt {
  height: 0;
  padding-inline: var(--space-4);
  overflow-y: auto;
  overscroll-behavior: contain;
  transition: height 0.2s ease-out;
}

/* Eingeklappt wird der Inhalt nicht gerendert: Seine Schriften lädt der
   Browser erst beim Öffnen (NFR-01). */
[data-stage="griff"]:not(.ziehen) .inhalt {
  content-visibility: hidden;
}

/* 55 %: So passen Titel, Schlüsselvers und Erzählspanne jedes Ereignisses
   bei 360 × 640 ohne Scrollen hinein (#18). */
[data-stage="halb"] .inhalt {
  height: 55dvh;
}

/* Die Höchsthöhe des Sheets begrenzt den Inhalt. */
[data-stage="voll"] .inhalt {
  height: 100dvh;
}

.ziehen .inhalt {
  transition: none;
}
</style>
