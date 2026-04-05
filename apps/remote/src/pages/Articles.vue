<script setup lang="ts">
import { useTitle } from '@vueuse/core'

useTitle('Статьи')
</script>
<template>
  <v-container fluid class="h-100">
    <v-sheet class="h-100 pa-5 bg-surface rounded-lg">
      <h1 class="text-headline-large mb-4">Статьи</h1>

      <RouterView />
    </v-sheet>
  </v-container>
</template>
