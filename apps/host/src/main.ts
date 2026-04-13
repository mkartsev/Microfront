import '@tabler/icons-webfont/dist/tabler-icons.min.css'
import 'vuetify/styles'
import './assets/css/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import type { RouteLocationNormalized } from 'vue-router'
import dataManager from 'core/api'
import { useAuth } from 'core/auth'
import { syncCurrentRemote } from 'core/remotes'
import { createAppVuetify } from 'ui'

import { createHostRouter } from '@/router'
import { readThemeForUser, resolveSystemTheme, useAppStore } from '@/stores/app.store'

import App from './App.vue'

async function init() {
  const authExplicit = import.meta.env.VITE_AUTH_BASE_URL as string | undefined
  const authDevFallback = import.meta.env.DEV ? 'http://localhost:4000' : ''
  const authBase = (authExplicit ?? authDevFallback).replace(/\/+$/, '')

  const apiExplicit = import.meta.env.VITE_API_URL as string | undefined
  const hostApiBase =
    (apiExplicit ?? '').trim().replace(/\/+$/, '') ||
    (import.meta.env.DEV ? 'http://localhost:3000' : '')

  dataManager.setAuthBaseUrl(authBase)
  dataManager.setHostBaseUrl(hostApiBase)
  dataManager.setDefaultScope('host')

  const auth = useAuth()
  await auth.refresh()

  const router = createHostRouter()
  const app = createApp(App)
  app.use(createPinia())
  const appStore = useAppStore()
  appStore.theme = readThemeForUser(auth.user.value?.id) ?? 'system'
  const initialTheme = appStore.theme
  app.use(
    createAppVuetify({
      defaultTheme: resolveSystemTheme(initialTheme)
    })
  )
  app.use(router)
  // До isReady() начальный URL может не совпасть с фактическим маршрутом - RouterView рисует не тот кадр
  await router.isReady()

  syncCurrentRemote(router.currentRoute.value.path, router.currentRoute.value.fullPath)

  router.afterEach((to: RouteLocationNormalized) => {
    syncCurrentRemote(to.path, to.fullPath)
    if (typeof to.meta.title === 'string') {
      document.title = to.meta.title
    }
  })
  app.mount('#app')
}

init()
