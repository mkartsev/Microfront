<script setup lang="ts">
import { computed, shallowRef} from 'vue'
import { currentRemote, remotes } from 'core/remotes'

import { useAuthStore } from '@/stores/auth.store'

import GlobalSnackbar from '@/components/GlobalSnackbar.vue'
import UserMenu from '@/components/UserMenu.vue'

const auth = useAuthStore()
const open = shallowRef(false)

// TODO: фильтровать remotes по доступным системам из данных юзера
const currentRemoteName = computed(() => currentRemote.value?.name ?? 'КУС')

const navItems = computed(() =>
  remotes.map((app) => ({
    title: app.name,
    value: app.path,
    props: {
      to: app.path,
      link: true,
      color: 'primary',
      active: currentRemote.value?.path === app.path
    }
  }))
)
</script>

<template>
  <v-app>
    <v-app-bar
      v-if="auth.isAuthenticated"
      class="px-2 border-b"
      color="surface"
      elevation="0"
    >
      <template #prepend>
        <v-app-bar-nav-icon @click="open = !open" />
      </template>

      <div class="logo">H</div>

      {{ currentRemoteName }}

      <v-spacer />
      <div class="d-flex align-center ga-2">
        <v-btn to="/" variant="text" size="small">Host</v-btn>
        <v-btn to="/remote" variant="text" size="small">Remote</v-btn>
        <v-btn to="/remote/articles" variant="text" size="small">Articles</v-btn>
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

    <GlobalSnackbar />
  </v-app>
</template>

<style scoped>
.logo {
  width: 32px;
  height: 32px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-inline: 8px;
  font-weight: 700;
  font-size: 0.9rem;
  color: rgb(var(--v-theme-on-primary));
  background: rgb(var(--v-theme-primary));
}
</style>
