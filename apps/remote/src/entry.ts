import { createApp, watch, type App as VueApp } from 'vue'
import type { Router } from 'vue-router'
import type { RouteLocationRaw } from 'vue-router'
import { createPinia, disposePinia, type Pinia } from 'pinia'
import { normalizeBasePath, normalizeSubpath } from 'core/navigation'
import { useCoreAuthSession } from 'core/auth'
import { createAppVuetify } from 'ui'
import { createRemoteRouter } from '@/router'

import App from '@/App.vue'

/*
 * Встроенный MF: один `window.history` у хоста; ремоут держит полноценный Vue Router (memory + те же routes),
 * чтобы без изменений работали RouterLink, Vuetify `v-* :to`, guards, useRoute().
 * Исходящая навигация проксируется в хост (`hostNavigate`); входящая — `subpath` → applyHostSubpath (rawReplace).
 */

export type RemoteMountProps = {
  appBase: string
  subpath: string
  hostNavigate?: (payload: { path: string; replace?: boolean }) => void | Promise<void>
}

let app: VueApp<Element> | null = null
let router: Router | null = null
let pinia: Pinia | null = null
let stopAuthWatch: (() => void) | null = null
let remoteMswHandlersRegistered = false

/**
 * Единственная точка применения `subpath` с хоста к внутреннему роутеру ремоута (память / history).
 * Вызывается из `mount` (первый раз) и из `update` при смене URL на хосте.
 */
let applyHostSubpath: (subpath: string) => Promise<void> = async () => {}

export async function mount(container: HTMLElement, props: RemoteMountProps) {
  unmount()

  const base = normalizeBasePath(props.appBase)
  const embedded = Boolean(props.hostNavigate)

  router = createRemoteRouter(props.appBase, embedded)
  pinia = createPinia()

  const rawPush = router.push.bind(router)
  const rawReplace = router.replace.bind(router)
  let syncingFromHost = false

  applyHostSubpath = async (subpath: string) => {
    if (!router) return
    const target = normalizeSubpath(subpath)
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
    // Сначала меняем URL на хосте, затем сразу rawReplace во внутреннем роутере — иначе
    // currentRoute и активные ссылки в ремоуте ждут лишь update() с пропом с хоста.
    router.push = (to: RouteLocationRaw) => {
      if (syncingFromHost) return rawPush(to)
      const r = router!.resolve(to)
      return (async () => {
        await hostNavigate({ path: r.path, replace: false })
        syncingFromHost = true
        try {
          if (router!.currentRoute.value.path !== r.path) {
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
        syncingFromHost = true
        try {
          if (router!.currentRoute.value.path !== r.path) {
            await rawReplace(r.path)
          }
        } finally {
          syncingFromHost = false
        }
      })()
    }
  }

  const instance = createApp(App)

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
  instance.use(createAppVuetify())
  instance.use(router)
  instance.mount(container)
  app = instance

  await router.isReady()

  if (import.meta.env.DEV) {
    void import('@/mocks/handlers').then(({ remoteHandlers }) => {
      if (app !== instance) return

      void import('mock-api').then(async ({ ensureMockWorkerStarted, registerMockHandlers }) => {
        await ensureMockWorkerStarted()
        registerMockHandlers('remote', remoteHandlers)
        remoteMswHandlersRegistered = true
      })
    })
  }

  const coreSession = useCoreAuthSession()
  stopAuthWatch = watch(
    coreSession.isAuthenticated,
    (authenticated) => {
      if (!router) return
      const currentRoute = router.currentRoute.value
      const requiresAuth = Boolean(currentRoute.meta?.requiresAuth)
      if (!requiresAuth || authenticated) return
      void router.replace('/')
    }
  )

  await applyHostSubpath(props.subpath)

  if (!embedded && base !== '/' && typeof window !== 'undefined') {
    const currentPath = window.location.pathname
    if (!currentPath.startsWith(`${base}/`) && currentPath !== base) {
      window.history.replaceState(window.history.state, '', base)
    }
  }
}

export function update(props: RemoteMountProps) {
  void applyHostSubpath(props.subpath)
}

export function unmount() {
  if (import.meta.env.DEV && remoteMswHandlersRegistered) {
    void import('mock-api').then(({ unregisterMockHandlers }) => {
      unregisterMockHandlers('remote')
    })
    remoteMswHandlersRegistered = false
  }

  applyHostSubpath = async () => {}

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
}
