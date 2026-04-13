import { createRouter, createWebHistory } from 'vue-router'
import { type AppConfig } from 'core/types'
import { useAuth } from 'core/auth'
import { remotes } from 'core/remotes'
import Home from '@/pages/Home.vue'
import Login from '@/pages/Login.vue'

function normalizeRedirect(value: unknown) {
  if (typeof value !== 'string' || value.length === 0) return '/'
  return value.startsWith('/') ? value : '/'
}

// TODO надо фильтровать remotes по доступным системам из данных юзера
export function createHostRouter() {
  const remoteRoutes = remotes.map((remote: AppConfig) => ({
    path: `${remote.path}/:pathMatch(.*)*`,
    name: `remote-${remote.id}`,
    component: Home,
    meta: {
      requiresAuth: true,
      remoteId: remote.id
    }
  }))

  const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
      {
        path: '/',
        name: 'home',
        component: Home,
        meta: {
          requiresAuth: true
        }
      },
      {
        path: '/login',
        name: 'login',
        component: Login
      },
      ...remoteRoutes
    ]
  })

  router.beforeEach((to) => {
    const auth = useAuth()

    if (to.name === 'login' && auth.isAuthenticated.value) {
      return normalizeRedirect(to.query.redirect)
    }

    if (!to.meta.requiresAuth) return true

    if (auth.isAuthenticated.value) return true

    return {
      name: 'login',
      query: { redirect: to.fullPath }
    }
  })

  return router
}
