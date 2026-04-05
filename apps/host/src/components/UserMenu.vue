<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useTheme } from 'vuetify'
import { useUiStore } from '@/stores/ui.store'
import { useAuthStore } from '@/stores/auth.store'

const ui = useUiStore()
const theme = useTheme()
const auth = useAuthStore()
const router = useRouter()

const isDark = computed(() => ui.appearance === 'dark')

function toggleAppearance() {
  const next = ui.appearance === 'dark' ? 'light' : 'dark'
  ui.setAppearance(next)
  ui.setTheme(next)
  theme.change(next)
}

async function handleLogout() {
  await auth.logout()
  await router.replace({ name: 'login' })
}
</script>

<template>
  <v-menu location="bottom end" :close-on-content-click="false">
    <template #activator="{ props: activatorProps }">
      <v-btn
        v-bind="activatorProps"
        variant="text"
        color="primary"
        rounded="pill"
        height="44"
        class="py-2 px-3"
      >
        <template #prepend>
          <v-avatar :image="auth.user?.photo" size="32" />
        </template>
        {{ auth.user?.short_name ?? 'Гость' }}
      </v-btn>
    </template>

    <v-list min-width="260" density="compact" slim nav>
      <v-list-item
        :title="auth.user?.name ?? 'Гость'"
        :subtitle="auth.user?.email"
        two-line
        link
        prepend-icon="user"
      />
      <v-list-item
        link
        :title="isDark ? 'Светлая тема' : 'Тёмная тема'"
        :prepend-icon="isDark ? 'sun' : 'moon'"
        @click="toggleAppearance"
      />
      <v-divider class="my-2" />
      <v-list-item
        title="Выйти"
        prepend-icon="logout"
        @click="handleLogout"
      />
    </v-list>
  </v-menu>
</template>
