import { readFileSync } from 'node:fs'
import type { AppConfig } from '../types'

const MANIFEST_LABEL = 'apps.manifest.json'

interface AppsManifestFile {
  apps: AppConfig[]
}

function isAppsManifestFile(value: unknown): value is AppsManifestFile {
  return (
    typeof value === 'object' &&
    value !== null &&
    Array.isArray((value as Record<string, unknown>).apps)
  )
}

function normalizeAppPath(path: string): string {
  const normalized = `/${path.replace(/^\/+|\/+$/g, '')}`
  if (normalized === '/') {
    throw new Error(`${MANIFEST_LABEL}: путь приложения не должен вести на "/"`)
  }

  return normalized
}

function normalizePort(value: unknown, appId: string): number {
  if (value === undefined || value === null || value === '') {
    throw new Error(`${MANIFEST_LABEL}: приложение "${appId}" должно задавать port`)
  }
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) {
    throw new Error(
      `${MANIFEST_LABEL}: поле port у "${appId}" должно быть положительным числом`
    )
  }
  return n
}

function normalizeOptionalEntry(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined
  const s = String(value).trim()
  return s === '' ? undefined : s
}

function normalizeManifestEntry(entry: AppConfig): AppConfig {
  const path = normalizeAppPath(entry.path)
  const port = normalizePort(entry.port, entry.id)
  const entryUrl = normalizeOptionalEntry(entry.entry)

  const next: AppConfig = {
    id: entry.id,
    name: entry.name,
    path,
    port
  }
  if (entryUrl !== undefined) next.entry = entryUrl
  return next
}

export function readAppsManifest(manifestPath: string): AppConfig[] {
  const raw = JSON.parse(readFileSync(manifestPath, 'utf-8')) as unknown

  if (!isAppsManifestFile(raw)) {
    throw new Error(`Файл ${MANIFEST_LABEL} должен содержать массив "apps"`)
  }

  const rows = raw.apps
  const apps = rows.map((entry) => normalizeManifestEntry(entry))

  const ids = new Set<string>()
  const paths = new Set<string>()

  for (const app of apps) {
    if (ids.has(app.id)) {
      throw new Error(`${MANIFEST_LABEL}: дублируется id "${app.id}"`)
    }

    ids.add(app.id)

    if (paths.has(app.path)) {
      throw new Error(`${MANIFEST_LABEL}: дублируется путь "${app.path}"`)
    }

    paths.add(app.path)
  }

  return apps
}