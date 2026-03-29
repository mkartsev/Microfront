<script setup lang="ts">
import { useAppStore } from '@/stores/app.store'

const store = useAppStore()
</script>

<template>
  <v-container fluid>
    <h2>Remote Example</h2>
    <p>This is example page inside remote router.</p>
    <p>Remote pinia counter (shared inside remote only): {{ store.counter }}</p>
  </v-container>
</template>
