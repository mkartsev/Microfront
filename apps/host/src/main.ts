import './assets/main.css'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { refreshSession } from 'core/auth'
import { createAppVuetify } from 'ui'
import App from './App.vue'
import router from './router'

async function init() {
  if (import.meta.env.DEV) {
    await import('./mocks/register')
    const { ensureMockWorkerStarted } = await import('mock-api')
    await ensureMockWorkerStarted()
  }

  await refreshSession()

  const app = createApp(App)
  app.use(createPinia())
  app.use(createAppVuetify())
  app.use(router)
  // До isReady() начальный URL может не совпасть с фактическим маршрутом - RouterView рисует не тот кадр
  await router.isReady()
  app.mount('#app')
}

void init()
