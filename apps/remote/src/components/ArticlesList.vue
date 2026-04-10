<script setup lang="ts">
import { onMounted, ref } from 'vue'
// import { dataManager } from 'core/api'
import { useHostSnackbar } from '@/composables/useHostSnackbar'

type ArticleSummary = {
  id: string
  title: string
  excerpt: string
}

const { showError } = useHostSnackbar()
const articles = ref<ArticleSummary[]>([])
const loading = ref(true)

// async function fetchArticles() {
//   loading.value = true
//   const response = await dataManager.get('/api/articles')

//   if (response.success) {
//     articles.value = response.data
//   } else {
//     showError(`Не удалось загрузить статьи\n${response.errMsg}`)
//   }

//   loading.value = false
// }

// onMounted(async () => {
//   await fetchArticles()
// })
</script>

<template>
  <v-list
    :loading="loading"
    lines="three"
    class="pa-0"
  >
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
