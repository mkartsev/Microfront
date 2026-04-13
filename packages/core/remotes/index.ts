import manifestJson from '../../../apps.manifest.json' with { type: 'json' }
import { normalizeBasePath, subpathFromHostFullPath } from '../navigation/index.ts'
import type { AppConfig } from '../types/index.ts'
import { shallowRef } from 'vue'

const MANIFEST_FILE = 'apps.manifest.json'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function parseManifest(raw: unknown, source: string): AppConfig[] {
  if (!isRecord(raw) || !Array.isArray(raw.apps)) {
    throw new Error(`Файл ${source} должен содержать массив "apps"`)
  }

  const ids = new Set<string>()
  const paths = new Set<string>()

  return raw.apps.map((entry, index) => {
    if (!isRecord(entry)) {
      throw new Error(`${source}: apps[${index}] должен быть объектом`)
    }

    if (typeof entry.id !== 'string' || entry.id.trim().length === 0) {
      throw new Error(`${source}: apps[${index}].id должен быть непустой строкой`)
    }
    if (typeof entry.name !== 'string' || entry.name.trim().length === 0) {
      throw new Error(`${source}: apps[${index}].name должен быть непустой строкой`)
    }
    if (typeof entry.path !== 'string' || entry.path.trim().length === 0) {
      throw new Error(`${source}: apps[${index}].path должен быть непустой строкой`)
    }

    const id = entry.id
    const name = entry.name
    const path = normalizeBasePath(entry.path)
    const port = Number(entry.port)

    if (path === '/') {
      throw new Error(`${source}: путь приложения не должен вести на "/"`)
    }
    if (!Number.isFinite(port) || port <= 0) {
      throw new Error(
        `${source}: поле port у "${id}" должно быть положительным числом`
      )
    }
    if (ids.has(id)) {
      throw new Error(`${source}: дублируется id "${id}"`)
    }
    if (paths.has(path)) {
      throw new Error(`${source}: дублируется путь "${path}"`)
    }

    ids.add(id)
    paths.add(path)

    return { id, name, path, port }
  })
}

function getRemoteByPath(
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

function getCurrentRemote(pathname?: string): AppConfig | null {
  if (typeof pathname === 'string' && pathname.length > 0) {
    return getRemoteByPath(pathname, remotes) ?? null
  }

  if (typeof window !== 'undefined' && typeof window.location?.pathname === 'string') {
    return getRemoteByPath(window.location.pathname, remotes) ?? null
  }

  if (typeof process !== 'undefined' && typeof process.cwd === 'function') {
    const cwd = process.cwd().replace(/\\/g, '/')
    const folder = cwd.split('/').pop()
    if (folder) {
      return remotes.find((entry) => entry.id === folder) ?? null
    }
  }

  return null
}

const initialPathname = typeof window !== 'undefined' ? window.location.pathname : undefined
const initialFullPath = typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}${window.location.hash}` : '/'

export const remotes: AppConfig[] = parseManifest(manifestJson, MANIFEST_FILE)
export const currentRemote = shallowRef<AppConfig | null>(
  getCurrentRemote(initialPathname)
)
export const currentRemoteSubpath = shallowRef<string>(
  currentRemote.value ? subpathFromHostFullPath(initialFullPath, currentRemote.value.path) : '/'
)

export function syncCurrentRemote(path: string, fullPath: string) {
  const remote = getCurrentRemote(path)
  currentRemote.value = remote
  currentRemoteSubpath.value = remote ? subpathFromHostFullPath(fullPath, remote.path) : '/'
}
