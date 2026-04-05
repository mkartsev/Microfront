<script setup lang="ts">
import { useTitle } from '@vueuse/core'
import { useAppStore } from '@/stores/app.store'

const store = useAppStore()

useTitle('Главная')
</script>

<template>
  <v-container fluid class="h-100">
    <v-sheet class="h-100 pa-5 bg-surface rounded-lg">
      <h1 class="text-headline-large mb-4">Домашняя</h1>
      <h2 class="text-headline-medium mb-4">Обычная страница приложения</h2>
      <p class="mb-2">Счетчик: {{ store.counter }}</p>
      <v-btn-group variant="outlined" size="small" density="comfortable">
        <v-btn @click="store.decrement()">-</v-btn>
        <v-btn @click="store.increment()">+</v-btn>
      </v-btn-group>
    </v-sheet>
  </v-container>
</template>
