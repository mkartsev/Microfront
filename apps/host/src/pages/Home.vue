<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { getRemoteByPath, subpathFromHostFullPath } from 'core/navigation'
import { REMOTES } from 'virtual:mf-remotes'
import { useAuthStore } from '@/stores/auth.store'
import RemoteMount from '@/components/RemoteMount.vue'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()

const activeRemote = computed(() => getRemoteByPath(route.path, REMOTES))
const isRemotePage = computed(() => Boolean(activeRemote.value))

const remoteSubpath = computed(() => {
  const base = activeRemote.value?.path
  if (!base) return '/'
  return subpathFromHostFullPath(route.fullPath, base)
})

const isDev = import.meta.env.DEV

const email = ref('test@test.com')
const password = ref('yCHOjgKhp8')
const save = ref(true)
const error = ref('')
const loading = ref(false)

const mockProbeLoading = ref(false)
const mockProbeResult = ref('')

async function onSubmit() {
  error.value = ''
  loading.value = true
  try {
    const emailStr = email.value.trim()
    const passwordStr = password.value
    await auth.login({ email: emailStr, password: passwordStr })

    const redirect = (route.query.redirect as string) || '/'
    await nextTick()
    await router.replace(redirect)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Ошибка входа'
  } finally {
    loading.value = false
  }
}

async function probeHostMockApi() {
  mockProbeLoading.value = true
  mockProbeResult.value = ''
  try {
    const response = await fetch('/api/auth/me')
    const data = await response.json()
    mockProbeResult.value = JSON.stringify(
      { status: response.status, data },
      null,
      2
    )
  } catch (e) {
    mockProbeResult.value = e instanceof Error ? e.message : String(e)
  } finally {
    mockProbeLoading.value = false
  }
}
</script>

<template>
  <template v-if="!isRemotePage">
    <v-toolbar v-if="auth.isAuthenticated" color="surface" flat>
      <template #title>
        <h2 class="text-h4 font-weight-bold">Хост</h2>
      </template>
    </v-toolbar>

    <v-container fluid class="d-flex flex-column h-100">
      <p v-if="auth.isAuthenticated">Выберите систему для перехода:</p>

      <v-card v-else class="w-25 ma-auto">
        <v-card-text>
          <v-form @submit.prevent="onSubmit">
            <v-card-title></v-card-title>
            <v-text-field
              v-model="email"
              type="email"
              placeholder="Email"
              label="Email"
              required
            />
            <v-text-field
              v-model="password"
              type="password"
              placeholder="Пароль"
              label="Пароль"
              required
            />
            <v-checkbox v-model="save" label="Запомнить меня" />
            <p v-if="error">{{ error }}</p>
            <v-btn type="submit" :disabled="loading">
              {{ loading ? 'Вход...' : 'Войти' }}
            </v-btn>
          </v-form>
          <p class="text-caption text-medium-emphasis mt-4">
            В dev без бэкенда:
            <br />
            <code>test@test.com</code>
            <br />
            <code>yCHOjgKhp8</code>
          </p>
        </v-card-text>
      </v-card>

      <div v-if="auth.isAuthenticated">
        <v-btn v-for="app in REMOTES" :key="app.id" :to="app.path">
          {{ app.name }}
        </v-btn>
      </div>

      <div v-if="auth.isAuthenticated ?? isDev" style="margin-top: 16px; width: 100%">
        <v-btn
          type="button"
          :loading="mockProbeLoading"
          @click="probeHostMockApi"
        >
          Проверить host mock API
        </v-btn>
        <pre
          v-if="mockProbeResult"
          style="margin-top: 8px; white-space: pre-wrap"
          >{{ mockProbeResult }}</pre
        >
      </div>
    </v-container>
  </template>

  <RemoteMount
    v-else-if="activeRemote"
    :app-id="activeRemote.id"
    :app-entry="activeRemote.entry"
    :app-base="activeRemote.path"
    :subpath="remoteSubpath"
  />
</template>

<style></style>
