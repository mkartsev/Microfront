<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import type { ResolvedAppConfig } from 'core/types'
import UserMenu from '@/components/UserMenu.vue'
import { useAuthStore } from '@/stores/auth.store'
import { useShellStore } from '@/stores/shell.store'

const props = defineProps<{
  apps: ResolvedAppConfig[]
  currentApp: ResolvedAppConfig | null
}>()

const auth = useAuthStore()
const shell = useShellStore()
const open = shallowRef(false)

const currentAppName = computed(() => props.currentApp?.name ?? 'КУС')
const shellMessage = computed(() => shell.message || 'Подключаем приложение...')

const navItems = computed(() =>
  props.apps.map((app) => ({
    title: app.name,
    value: app.path,
    props: {
      to: app.path,
      link: true,
      color: 'primary',
      active: props.currentApp?.path === app.path
    }
  }))
)
</script>

<template>
  <v-app>
    <v-app-bar
      v-if="auth.isAuthenticated"
      class="px-4 border-b"
      color="surface"
      elevation="0"
    >
      <template #prepend>
        <v-app-bar-nav-icon @click="open = !open" />
      </template>

      <v-img
        class="mx-2"
        max-width="40"
        src="https://cdn.vuetifyjs.com/docs/images/logos/v.svg"
      />

      {{ currentAppName }}

      <v-spacer />
      <div class="d-flex align-center ga-2">
        <v-btn to="/" variant="text" size="small">Host</v-btn>
        <v-btn to="/remote" variant="text" size="small">Remote</v-btn>
        <v-btn to="/remote/example" variant="text" size="small">Example</v-btn>
      </div>
      <v-spacer />

      <template #append>
        <UserMenu />
      </template>
    </v-app-bar>

    <v-navigation-drawer
      v-if="auth.isAuthenticated"
      v-model="open"
      disable-resize-watcher
      temporary
      width="360"
    >
      <v-list :items="navItems" density="compact" nav slim />
    </v-navigation-drawer>

    <slot />

    <transition name="shell-loader-fade">
      <div
        v-if="shell.loading"
        class="shell-loader"
        role="status"
        aria-live="polite"
      >
        <div class="shell-loader__panel">
          <v-progress-circular
            color="primary"
            size="56"
            width="4"
            indeterminate
          />
          <div class="shell-loader__title">{{ shellMessage }}</div>
          <div class="shell-loader__subtitle">
            Собираем интерфейс и синхронизируем маршруты
          </div>
        </div>
      </div>
    </transition>
  </v-app>
</template>

<style scoped>
.shell-loader {
  position: fixed;
  inset: 0;
  z-index: 2500;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  backdrop-filter: blur(3px);
}

.shell-loader__panel {
  min-width: 320px;
  max-width: 520px;
  display: grid;
  justify-items: center;
  gap: 12px;
  padding: 28px 32px;
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.9);
  box-shadow: 0 16px 56px rgba(1, 12, 34, 0.28);
  text-align: center;
}

.shell-loader__title {
  font-size: 1.02rem;
  line-height: 1.35;
  font-weight: 600;
  color: #0d2740;
}

.shell-loader__subtitle {
  font-size: 0.87rem;
  line-height: 1.35;
  color: #36556e;
}

.shell-loader-fade-enter-active,
.shell-loader-fade-leave-active {
  transition: opacity 0.22s ease;
}

.shell-loader-fade-enter-from,
.shell-loader-fade-leave-to {
  opacity: 0;
}
</style>
