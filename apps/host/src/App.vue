<script setup lang="ts">
defineOptions({ name: 'Host' })

import { watch } from 'vue'
import { usePreferredDark } from '@vueuse/core'
import { RouterView } from 'vue-router'
import { useTheme } from 'vuetify'
import { readThemeForUser, resolveSystemTheme, useAppStore } from '@/stores/app.store'
import { useAuthStore } from '@/stores/auth.store'
import BaseLayout from '@/layout/BaseLayout.vue'

const auth = useAuthStore()
const appStore = useAppStore()
const vuetifyTheme = useTheme()
const isPreferredDark = usePreferredDark()

watch(
  [() => appStore.theme, isPreferredDark],
  () => {
    vuetifyTheme.change(
      resolveSystemTheme(appStore.theme, isPreferredDark.value)
    )
  },
  { immediate: true }
)

watch(
  () => auth.user?.id,
  (id, prevId) => {
    if (id) {
      appStore.theme = readThemeForUser(id) ?? 'system'
    } else if (prevId) {
      appStore.theme = 'system'
    }
  }
)
</script>

<template>
  <BaseLayout>
    <RouterView />
  </BaseLayout>
</template>
