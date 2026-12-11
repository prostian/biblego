<script setup lang="ts">
import { texts } from "../ui/texte";
</script>

<template>
  <main>
    <h1>{{ texts.webglHint.title }}</h1>
    <p>{{ texts.webglHint.cause }}</p>
    <p>{{ texts.webglHint.remedy }}</p>
  </main>
</template>

<style scoped>
main {
  padding: 0 var(--space-4);
}
</style>
