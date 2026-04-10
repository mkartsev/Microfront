<script setup lang="ts">
import type { AppConfig } from 'core/types'
import { useRouter } from 'vue-router'

const props = withDefaults(
  defineProps<{
    apps: AppConfig[]
    currentAppId: string
    hostUrl?: string
    collapsed?: boolean
  }>(),
  { hostUrl: '' }
)

const router = useRouter()

function navigateToApp(path: string) {
  const active = props.apps.find((a) => a.id === props.currentAppId)
  if (!path || active?.path === path) return
  if (props.hostUrl) {
    window.location.href = props.hostUrl + path
    return
  }
  void router.push(path)
}
</script>

<template>
  <v-menu location="bottom">
    <template #activator="{ props: activatorProps }">
      <v-btn
        v-bind="activatorProps"
        variant="text"
        color="primary"
        density="comfortable"
        icon
        aria-label="Выбор приложения"
      >
        <v-icon icon="layout-grid" />
      </v-btn>
    </template>

    <v-list min-width="220">
      <v-list-item
        v-for="app in props.apps"
        :key="app.id"
        :active="app.id === props.currentAppId"
        :title="app.name"
        @click="navigateToApp(app.path)"
      />
    </v-list>
  </v-menu>
</template>

<style>
</style>
