<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useTitle } from '@vueuse/core'

const route = useRoute()

const id = computed(() => String(route.params.id ?? ''))

const bodies: Record<string, string> = {
  '1':
    'Module Federation позволяет подгружать отдельные бандлы приложений во время выполнения. ' +
    'Хост объявляет remotes, ремоут экспонирует модули — например точку входа с mount().',
  '2':
    'Роутер ремоута использует базу из createWebHistory(base), а полный URL на хосте совпадает с ' +
    'префиксом приложения. Навигация «наружу» идёт через hostNavigate, чтобы строка браузера оставалась единой.',
  '3':
    'Пакет core шарится как singleton: авторизация и типы доступны и хосту, и ремоуту без дублирования логики.'
}

const title = computed(() => {
  const titles: Record<string, string> = {
    '1': 'Введение в module federation',
    '2': 'Согласование роутинга с хостом',
    '3': 'Общий слой core и авторизация'
  }
  return titles[id.value] ?? 'Статья'
})

const body = computed(() => bodies[id.value] ?? 'Текст для этой статьи ещё не добавлен.')

useTitle(title.value)
</script>

<template>
  <p class="text-label-small text-medium-emphasis mb-1">Статья № {{ id }}</p>
  <h2 class="text-headline-medium mb-4">{{ title }}</h2>
  <p class="text-body-1 text-medium-emphasis" style="max-width: 72ch">
    {{ body }}
  </p>
</template>
