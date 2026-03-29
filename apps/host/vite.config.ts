import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import vuetify from 'vite-plugin-vuetify'
import { federation } from '@module-federation/vite'
import { federationVuePlugin } from 'core/plugins/federation-vue'
import { readAppsManifest } from 'core/manifest'
import type { AppConfig, ResolvedAppConfig } from 'core/types'

const here = fileURLToPath(new URL('.', import.meta.url))
const manifestPath = path.resolve(here, '../../apps.manifest.json')

function remoteEntryUrl(app: AppConfig): string {
  const url = app.entry?.trim()
  if (url) return url
  return `http://localhost:${app.port}/remoteEntry.js`
}

function toFederationRemotes(apps: AppConfig[]) {
  return apps.reduce<Record<string, { type: 'module'; name: string; entry: string }>>(
    (acc, app) => {
      acc[app.id] = {
        type: 'module',
        name: app.id,
        entry: remoteEntryUrl(app)
      }
      return acc
    },
    {}
  )
}

function virtualRemotesManifest(apps: AppConfig[]): Plugin {
  const id = 'virtual:mf-remotes'
  const resolved = `\0${id}`
  const payload: ResolvedAppConfig[] = apps.map((app) => ({
    ...app,
    entry: remoteEntryUrl(app)
  }))
  const loaders = apps
    .map((app) => {
      const safeId = JSON.stringify(app.id)
      return `if (appId === ${safeId}) return import('${app.id}/entry')`
    })
    .join('\n')

  return {
    name: 'virtual-mf-remotes',
    resolveId(source) {
      if (source === id) return resolved
    },
    load(source) {
      if (source !== resolved) return
      return `export const REMOTES = ${JSON.stringify(payload)}
export async function loadRemoteEntry(appId) {
${loaders}
  throw new Error('Unknown remote id: ' + appId)
}`
    }
  }
}

const manifestApps = readAppsManifest(manifestPath)

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  plugins: [
    federationVuePlugin('mf-host'),
    vuetify({ autoImport: true }),
    virtualRemotesManifest(manifestApps),
    federation({
      name: 'host',
      hostInitInjectLocation: 'entry',
      remotes: toFederationRemotes(manifestApps),
      shared: {
        vue: { singleton: true },
        pinia: { singleton: true },
        'vue-router': { singleton: false, requiredVersion: '^5.0.4' },
        core: { singleton: true, requiredVersion: '0.0.0' }
      },
      dts: false
    })
  ],
  optimizeDeps: {
    // Уменьшает «optimized dependencies changed. reloading» при первой подгрузке remote/entry + Vuetify из ремоута.
    include: ['remote/entry']
  },
  server: {
    port: 3000,
    strictPort: true
  },
  build: {
    outDir: '../../dist/host'
  }
})
