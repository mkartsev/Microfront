import type {
  RouteLocationNormalizedLoaded,
  RouteLocationRaw,
  RouteLocationResolved,
  Router
} from 'vue-router'
import type { ResolvedAppConfig } from '../types'

export function getRemoteByPath(
  pathname: string,
  remotes: readonly ResolvedAppConfig[]
): ResolvedAppConfig | undefined {
  const normalizedPath = normalizeBasePath(pathname)
  return remotes.find((entry) => {
    const base = normalizeBasePath(entry.path)
    if (base === '/') return normalizedPath === '/'
    return normalizedPath === base || normalizedPath.startsWith(`${base}/`)
  })
}

export function normalizePath(value: string) {
  const trimmed = value.trim()
  if (!trimmed || trimmed === '/') return '/'
  return `/${trimmed.replace(/^\/+|\/+$/g, '')}`
}

export function normalizeBasePath(value: string) {
  return normalizePath(String(value ?? '').trim())
}

export function normalizeSubpath(value: string) {
  const trimmed = String(value ?? '').trim()
  if (!trimmed || trimmed === '/') return '/'
  return `/${trimmed.replace(/^\/+/, '')}`
}

/**
 * Хвост пути вложенного приложения из `route.fullPath` хоста
 * (например fullPath `/remote/example` и base `/remote` → `/example`).
 * Надёжнее, чем `params.pathMatch` у repeatable catch-all — там часто массив.
 */
export function subpathFromHostFullPath(
  fullPath: string,
  appBase: string
): string {
  const base = normalizeBasePath(appBase)
  const pathOnly = (fullPath.split('?')[0].split('#')[0] || '/').trim()
  const fp = pathOnly.startsWith('/') ? pathOnly : `/${pathOnly}`
  if (base === '/') return normalizeSubpath(fp)
  if (fp === base || fp === `${base}/`) return '/'
  if (!fp.startsWith(`${base}/`)) return '/'
  return normalizeSubpath(fp.slice(base.length))
}

export function buildAppPath(path: string, appBase?: string) {
  const normalizedPath = normalizePath(path)
  const base = appBase ? normalizePath(appBase) : ''

  if (!base || base === '/') return normalizedPath

  if (normalizedPath === base || normalizedPath.startsWith(`${base}/`)) {
    return normalizedPath
  }

  if (normalizedPath === '/') return base

  return normalizePath(`${base}/${normalizedPath.replace(/^\/+/, '')}`)
}

function shouldPrefixPath(path: string) {
  if (!path) return false
  if (!path.startsWith('/')) return false
  if (path.startsWith('//')) return false
  if (/^[a-z][a-z0-9+.-]*:/i.test(path)) return false
  return true
}

function withBase(to: RouteLocationRaw, appBase?: string): RouteLocationRaw {
  const base = appBase && appBase !== '/' ? normalizePath(appBase) : null
  if (!base) return to

  if (typeof to === 'object' && to !== null && 'name' in to) {
    return to
  }

  if (typeof to === 'string') {
    if (!shouldPrefixPath(to)) return to
    return buildAppPath(to, base)
  }

  if (typeof to === 'object' && to !== null && 'path' in to) {
    const path = (to as { path?: string }).path
    if (typeof path !== 'string' || !shouldPrefixPath(path)) return to
    return { ...to, path: buildAppPath(path, base) }
  }

  return to
}

const BRIDGE = Symbol('remoteNavBridge')

/**
 * Обёртка push/replace/resolve с доп. префиксом пути приложения.
 *
 * Не используйте вместе с createWebHistory(appBase) на том же роутере: history уже добавляет
 * base к URL, а подстановка appBase здесь превращает '/page' в '/remote/page' и ломает
 * matcher (в records путь '/page', а не '/remote/page')
 * Для встроенного ремоута достаточно createRouter({ history: createWebHistory(base), routes })
 * и обычных ссылок to="/page" или { name: '...' }
 */
export function installRemoteNavBridge(router: Router, appBase?: string) {
  if ((router as unknown as Record<symbol, boolean>)[BRIDGE]) return
  ;(router as unknown as Record<symbol, boolean>)[BRIDGE] = true

  const push = router.push.bind(router)
  const replace = router.replace.bind(router)
  const resolve = router.resolve.bind(router)

  router.push = (to) => push(withBase(to, appBase))
  router.replace = (to) => replace(withBase(to, appBase))
  router.resolve = ((
    to: RouteLocationRaw,
    currentLocation?: RouteLocationNormalizedLoaded
  ): RouteLocationResolved =>
    resolve(withBase(to, appBase), currentLocation)) as Router['resolve']
}
