<script setup lang="ts">
import { texts } from "../ui/texte";
</script>

<template>
  <main>
    <h1>{{ texts.siteName }}</h1>
  </main>
</template>

<style scoped>
main {
  padding: 0 var(--space-4);
}
</style>
