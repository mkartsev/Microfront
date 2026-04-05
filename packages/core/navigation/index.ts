import type { AppConfig } from '../types'

export function getRemoteByPath(
  pathname: string,
  remotes: readonly AppConfig[]
): AppConfig | undefined {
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
