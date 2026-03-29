import { createRouter, createWebHistory, createMemoryHistory } from 'vue-router'
import Home from '../pages/Home.vue'
import Example from '../pages/Example.vue'
import { normalizeBasePath } from 'core/navigation'
import { getAuthStatus } from 'core/auth'

/**
 * Маршруты ремоута — всегда **локальные** (`/`, `/example`), без префикса приложения в path.
 * Префикс хоста (`/remote`) задаётся только через `createWebHistory` / `createMemoryHistory(base)`.
 *
 * @param embedded — в хосте: memory history + зеркалирование URL через хост; standalone: web history.
 */
export function createRemoteRouter(base: string, embedded: boolean) {
  const normalizedBase = normalizeBasePath(base)
  const isStandalone = normalizedBase === '/'

  const history = embedded
    ? createMemoryHistory(normalizedBase)
    : createWebHistory(isStandalone ? '/' : normalizedBase)

  const router = createRouter({
    history,
    routes: [
      { path: '/', name: 'remote-home', component: Home },
      {
        path: '/example',
        name: 'remote-example',
        component: Example,
        meta: { requiresAuth: true }
      },
      { path: '/:pathMatch(.*)*', redirect: { name: 'remote-home' } }
    ]
  })

  router.beforeEach((to) => {
    if (!to.meta.requiresAuth) return true
    if (isStandalone) return true
    // Во встроенном MF доступ к /remote/* уже проверил хост; getAuthStatus() из shared core
    // иногда отстаёт по таймингу — не дублируем guard здесь.
    if (embedded) return true
    const auth = getAuthStatus()
    if (auth.isAuthenticated) return true
    return { name: 'remote-home' }
  })

  return router
}
