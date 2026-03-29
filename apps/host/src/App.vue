<script setup lang="ts">
defineOptions({ name: 'Host' })

import { RouterView } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { useCurrentApp } from '@/composables/useCurrentApp'
import BaseLayout from '@/layout/BaseLayout.vue'

const auth = useAuthStore()
auth.initSync()

// TODO: фильтровать remotes по доступным системам из данных юзера
const { remotes, currentApp } = useCurrentApp()
</script>

<template>
  <BaseLayout :apps="remotes" :current-app="currentApp">
    <RouterView />
  </BaseLayout>
</template>
