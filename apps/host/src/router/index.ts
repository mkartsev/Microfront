import { createRouter, createWebHistory } from 'vue-router'
import { getAuthStatus } from 'core/auth'
import { getRemoteByPath } from 'core/navigation'
import { REMOTES } from 'virtual:mf-remotes'
import Home from '@/pages/Home.vue'
import { useShellStore } from '@/stores/shell.store'

// TODO массив ремоутов получать не из виртуального модуля а из композабла useCurrentApp
// Он будет отдавать список всех ремоутов с учетом доступа юзера и активный текущий
const remoteRoutes = REMOTES.map((remote) => ({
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
      component: Home
    },
    ...remoteRoutes
  ]
})

router.beforeEach((to, from) => {
  const shell = useShellStore()
  const toRemote = getRemoteByPath(to.path, REMOTES)
  const fromRemote = getRemoteByPath(from.path, REMOTES)
  const enteringNewRemote = Boolean(
    toRemote && (!fromRemote || fromRemote.id !== toRemote.id)
  )

  if (enteringNewRemote && toRemote) {
    shell.start(`Загружаем ${toRemote.name}...`)
  }

  if (!to.meta.requiresAuth) return true

  const auth = getAuthStatus()
  if (auth.isAuthenticated) return true
  shell.reset()

  return {
    name: 'home',
    query: { redirect: to.fullPath }
  }
})

router.afterEach((to) => {
  const shell = useShellStore()
  const toRemote = getRemoteByPath(to.path, REMOTES)
  if (!toRemote) {
    void shell.stop()
  }
})

router.onError(() => {
  const shell = useShellStore()
  shell.reset()
})

export default router
