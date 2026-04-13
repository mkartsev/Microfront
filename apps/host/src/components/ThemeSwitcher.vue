<script setup lang="ts">
import { computed } from 'vue'
import { useAppStore } from '@/stores/app.store'

const appStore = useAppStore()

const themePreference = computed({
  get: () => appStore.theme,
  set: (v: string) => {
    if (v === 'light' || v === 'dark' || v === 'system') {
      appStore.setTheme(v)
    }
  }
})
</script>

<template>
  <v-btn-toggle
    v-model="themePreference"
    density="compact"
    variant="outlined"
    color="primary"
    size="small"
    slim
    mandatory
  >
    <v-btn value="light" prepend-icon="sun"> Светлая </v-btn>
    <v-btn value="dark" prepend-icon="moon"> Темная </v-btn>
    <v-btn value="system" prepend-icon="device-desktop"> Системная </v-btn>
  </v-btn-toggle>
</template>
