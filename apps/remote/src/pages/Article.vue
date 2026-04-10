<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useTitle } from '@vueuse/core'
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
  const response = await dataManager.get(`/api/articles/${id}`)

  if (response.success) {
    article.value = response.data
  } else {
    showError(`Не удалось загрузить статью\n${response.errMsg}`)
  }

  loading.value = false
}

onMounted(async () => {
  await fetchArticle(id.value)
})

</script>

<template>
  <v-card :loading="loading">
    <p class="text-label-small text-medium-emphasis mb-1">Статья № {{ id }}</p>
    <h2 class="text-headline-medium mb-4">{{ title }}</h2>
    <p class="text-body-1 text-medium-emphasis" style="max-width: 72ch">
      {{ body }}
    </p>
  </v-card>
</template>