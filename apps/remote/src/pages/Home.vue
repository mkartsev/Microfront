<script setup lang="ts">
import { useTitle } from '@vueuse/core'
import { useAppStore } from '@/stores/app.store'
import { useHostSnackbar } from '@/composables/useHostSnackbar'

useTitle('Главная')

const store = useAppStore()
const { showSuccess, showError, showWarning, showInfo, showSnackbar } = useHostSnackbar()

function showOlolo(message: string) {
  showSnackbar(message, {
    color: 'secondary',
    icon: { name: 'info-circle', color: 'onInfo' },
    action: () => console.log(message),
    actionText: 'message'
  })
}
</script>

<template>
  <v-container fluid class="h-100">
    <v-sheet class="h-100 pa-5 bg-surface rounded-lg">

      <h1 class="text-headline-large mb-4">Домашняя</h1>
      <h2 class="text-headline-medium mb-4">Обычная страница приложения</h2>
      <p class="mb-2">Счетчик: {{ store.counter }}</p>

      <v-btn-group variant="outlined" size="small" density="comfortable" class="mb-4">
        <v-btn @click="store.decrement()">-</v-btn>
        <v-btn @click="store.increment()">+</v-btn>
      </v-btn-group>

      <v-card class="mb-4">
        <v-card-title>Снэкбар хоста</v-card-title>
        <v-card-text>
          <p class="mb-2">Использует функции вызова из композабла <b>useHostSnackbar</b></p>
          <pre><code>const { showSuccess, showError, showWarning, showInfo, showSnackbar } = useHostSnackbar()</code></pre>
          <pre><code>showSuccess('Удачно')</code></pre>
        </v-card-text>
        <v-card-text>
          <div class="d-flex ga-2 align-center">
            <v-btn color="success" @click="showSuccess('Удачно')">Удачно</v-btn>
            <v-btn color="error" @click="showError('Ошибка')">Ошибка</v-btn>
            <v-btn color="warning" @click="showWarning('Предупреждение')">Предупреждение</v-btn>
            <v-btn color="info" @click="showInfo('Инфо')">Инфо</v-btn>
            <v-btn color="secondary" @click="showOlolo('Ололо!')">Ололо!</v-btn>
          </div>
        </v-card-text>
      </v-card>

    </v-sheet>
  </v-container>
</template>

<style scoped>
pre {
  padding: 1rem;
  font-family: 'Consolas';
  border-left: 4px solid rgba(var(--v-border-color), var(--v-border-opacity));
  background: var(--v-theme-surface);
  overflow-x: auto;
}

pre code {
  background: transparent;
  padding: 0;
}
</style>
