import './assets/css/main.css'

import { createApp, nextTick, watch, type App as VueApp } from 'vue'
import type { Router } from 'vue-router'
import type { RouteLocationRaw } from 'vue-router'
import { createPinia, disposePinia, type Pinia } from 'pinia'
import type { RemoteMountProps } from 'core/types'
import dataManager from 'core/api'
import { normalizeBasePath, normalizeSubpath } from 'core/navigation'
import { useAuth } from 'core/auth'
import { createAppVuetify } from 'ui'

import { setHostSnackbar } from '@/composables/useHostSnackbar'
import { createRemoteRouter } from '@/router'

import App from '@/App.vue'

export type { RemoteMountProps }

let app: VueApp<Element> | null = null
let router: Router | null = null
let pinia: Pinia | null = null
let vuetifyPlugin: ReturnType<typeof createAppVuetify> | null = null
let mountContainer: HTMLElement | null = null
let stopAuthWatch: (() => void) | null = null
let applyHostRemoteSubpath: (remoteSubpath: string) => Promise<void> = async () => {}

function themeFromHostContainer(el: HTMLElement | null): string {
  if (!el) return 'light'
  const raw = el.getAttribute('data-theme') ?? el.dataset.theme ?? ''
  return raw || 'light'
}

function syncThemeFromContainer(): void {
  if (!vuetifyPlugin || !mountContainer) return
  vuetifyPlugin.theme.change(themeFromHostContainer(mountContainer))
}

export async function mount(container: HTMLElement | null, props: RemoteMountProps) {
  if (!container) return

  unmount()

  const remoteApi = String(import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '')
  dataManager.setDefaultScope('remote')
  dataManager.setRemoteBaseUrl(remoteApi)

  mountContainer = container
  setHostSnackbar(props.hostSnackbar)

  const base = normalizeBasePath(props.remoteBase)
  const embedded = Boolean(props.hostNavigate)

  router = createRemoteRouter(props.remoteBase, embedded)
  pinia = createPinia()

  const rawPush = router.push.bind(router)
  const rawReplace = router.replace.bind(router)
  let syncingFromHost = false

  applyHostRemoteSubpath = async (remoteSubpath: string) => {
    if (!router) return
    const target = normalizeSubpath(remoteSubpath)
    if (router.currentRoute.value.path === target) return
    syncingFromHost = true
    try {
      await rawReplace(target)
    } finally {
      syncingFromHost = false
    }
  }

  if (embedded && props.hostNavigate) {
    const hostNavigate = props.hostNavigate
    router.push = (to: RouteLocationRaw) => {
      if (syncingFromHost) return rawPush(to)
      const r = router!.resolve(to)
      return (async () => {
        await hostNavigate({ path: r.path, replace: false })
        if (!router) return
        syncingFromHost = true
        try {
          if (router.currentRoute.value.path !== r.path) {
            await rawReplace(r.path)
          }
        } finally {
          syncingFromHost = false
        }
      })()
    }
    router.replace = (to: RouteLocationRaw) => {
      if (syncingFromHost) return rawReplace(to)
      const r = router!.resolve(to)
      return (async () => {
        await hostNavigate({ path: r.path, replace: true })
        if (!router) return
        syncingFromHost = true
        try {
          if (router.currentRoute.value.path !== r.path) {
            await rawReplace(r.path)
          }
        } finally {
          syncingFromHost = false
        }
      })()
    }
  }

  const instance = createApp(App)

  // magic
  // не удалять, иначе сторы в devtools не обновляются реактивно
  if (import.meta.env.DEV) {
    pinia.use(({ store }) => {
      const pushStateToDevtools = () => {
        try {
          const ctx = (window as any).__VUE_DEVTOOLS_KIT_CONTEXT__
          if (!ctx?.hooks) return

          const nodeId = store.$id

          const payload: any = {
            app: instance,
            inspectorId: 'pinia',
            nodeId,
            state: null
          }
          const hookCtx = { currentTab: 'custom-inspector:pinia' }

          ctx.hooks.callHookWith(
            (cbs: Function[]) => { cbs.forEach((cb: Function) => cb(payload, hookCtx)) },
            'getInspectorState'
          )
          if (!payload.state) return

          ctx.hooks.callHookWith(
            (cbs: Function[]) => {
              cbs.forEach((cb: Function) => cb({
                inspectorId: 'pinia',
                nodeId,
                state: payload.state
              }))
            },
            'sendInspectorStateToClient'
          )
        } catch { /* ignore */ }
      }

      store.$subscribe(() => queueMicrotask(pushStateToDevtools), { detached: true, flush: 'sync' })
    })
  }

  instance.use(pinia)
  vuetifyPlugin = createAppVuetify({
    defaultTheme: themeFromHostContainer(container)
  })
  instance.use(vuetifyPlugin)
  instance.use(router)
  instance.mount(container)
  app = instance

  await nextTick()
  syncThemeFromContainer()

  await router.isReady()

  const auth = useAuth()
  stopAuthWatch = watch(
    auth.isAuthenticated,
    (authenticated) => {
      if (!router) return
      const currentRoute = router.currentRoute.value
      const requiresAuth = Boolean(currentRoute.meta?.requiresAuth)
      if (!requiresAuth || authenticated) return
      if (embedded) return
      void router.replace('/')
    }
  )

  await applyHostRemoteSubpath(props.remoteSubpath)

  if (!embedded && base !== '/' && typeof window !== 'undefined') {
    const currentPath = window.location.pathname
    if (!currentPath.startsWith(`${base}/`) && currentPath !== base) {
      window.history.replaceState(window.history.state, '', base)
    }
  }
}

export function update(props: RemoteMountProps) {
  setHostSnackbar(props.hostSnackbar)
  syncThemeFromContainer()
  void applyHostRemoteSubpath(props.remoteSubpath)
}

export function unmount() {
  applyHostRemoteSubpath = async () => {}
  mountContainer = null
  vuetifyPlugin = null

  if (app) {
    app.unmount()
    app = null
  }

  if (router) {
    const history = router.options.history as { destroy?: () => void }
    history.destroy?.()
    router = null
  }

  if (pinia) {
    const stores: Map<string, { $dispose(): void }> = (pinia as any)._s
    stores.forEach((store) => store.$dispose())
    disposePinia(pinia)
    pinia = null
  }

  stopAuthWatch?.()
  stopAuthWatch = null

  setHostSnackbar()

  dataManager.setRemoteBaseUrl('')
  dataManager.setDefaultScope('host')
}
