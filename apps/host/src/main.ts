import './assets/main.css'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import type { RouteLocationNormalized } from 'vue-router'
import { refreshSession } from 'core/auth'
import { syncCurrentRemote } from 'core/remotes'
import { createAppVuetify } from 'ui'

import { createHostRouter } from '@/router'
import { readStoredUiTheme, readStoredUiAppearance } from '@/stores/ui.store'

import App from './App.vue'

async function init() {
  await refreshSession()

  const router = createHostRouter()
  const app = createApp(App)
  app.use(createPinia())
  app.use(
    createAppVuetify({
      defaultTheme: readStoredUiTheme() ?? 'light',
      defaultAppearance: readStoredUiAppearance() ?? 'eksmo'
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
