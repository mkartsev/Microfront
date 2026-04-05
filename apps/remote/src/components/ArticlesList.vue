<script setup lang="ts">
const articles = [
  {
    id: '1',
    title: 'Введение в module federation',
    excerpt: 'Как собирать хост и ремоуты, общие зависимости и точки входа.'
  },
  {
    id: '2',
    title: 'Согласование роутинга с хостом',
    excerpt: 'База приложения, подпуть и навигация наружу через колбэк хоста.'
  },
  {
    id: '3',
    title: 'Общий слой core и авторизация',
    excerpt: 'Сессия, токен и Pinia между приложениями в одной сборке.'
  }
] as const
</script>

<template>
  <v-list lines="three" class="bg-transparent pa-0">
    <v-list-item
      v-for="item in articles"
      :key="item.id"
      :to="{ name: 'remote-article', params: { id: item.id } }"
      rounded="lg"
      class="mb-2 border"
    >
      <v-list-item-title class="text-title-medium">
        {{ item.title }}
      </v-list-item-title>
      <v-list-item-subtitle class="text-wrap mt-1">
        {{ item.excerpt }}
      </v-list-item-subtitle>
      <template #append>
        <v-icon icon="chevron-right" />
      </template>
    </v-list-item>
  </v-list>
</template>
