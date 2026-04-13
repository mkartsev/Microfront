<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useTitle } from '@vueuse/core'
import dataManager from 'core/api'
import { useHostSnackbar } from '@/composables/useHostSnackbar'

type ArticleSummary = {
  id: string
  title: string
  excerpt: string
}
type ArticleDetail = ArticleSummary & {
  body: string
}

const { showError } = useHostSnackbar()
const route = useRoute()
const id = computed(() => String(route.params.id ?? ''))

const loading = ref(true)
const article = ref<ArticleDetail | null>(null)
const title = computed(() => article.value?.title ?? 'Статья')
const body = computed(() => article.value?.body ?? 'Текст для этой статьи ещё не добавлен.')

useTitle(title.value)

async function fetchArticle(id: string) {
  loading.value = true
  const response = await dataManager.get<ArticleDetail>(`/remote/articles/${id}`)

  if (response.success) {
    article.value = response.data
  } else {
    showError(`Не удалось загрузить статью\n${response.errMsg ?? ''}`)
  }

  loading.value = false
}

onMounted(async () => {
  await fetchArticle(id.value)
})

</script>

<template>
  <v-card :loading="loading">
    <v-card-title>{{ title }}</v-card-title>
    <v-card-subtitle>Статья № {{ id }}</v-card-subtitle>
    <v-card-text>
      {{ body }}
    </v-card-text>
  </v-card>
</template>