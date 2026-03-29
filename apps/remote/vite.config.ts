import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import vuetify from 'vite-plugin-vuetify'
import { federation } from '@module-federation/vite'
import { federationVuePlugin } from 'core/plugins/federation-vue'
import { readAppsManifest } from 'core/manifest'

const here = fileURLToPath(new URL('.', import.meta.url))
const manifestPath = path.resolve(here, '../../apps.manifest.json')
const apps = readAppsManifest(manifestPath)
const appFolderName = path.basename(path.resolve(here))
const app = apps.find((entry) => entry.id === appFolderName)

if (!app) {
  throw new Error(`Приложение с id "${appFolderName}" не найдено в apps.manifest.json`)
}

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  plugins: [
    federationVuePlugin(`mf-remote-${app.id}`),
    vuetify({ autoImport: true }),
    federation({
      name: app.id,
      hostInitInjectLocation: 'entry',
      filename: 'remoteEntry.js',
      exposes: {
        './entry': './src/entry.ts'
      },
      shared: {
        vue: { singleton: true },
        pinia: { singleton: true },
        'vue-router': { singleton: false, requiredVersion: '^5.0.4' },
        core: { singleton: true, requiredVersion: '0.0.0' }
      },
      dts: false
    })
  ],
  server: {
    host: 'localhost',
    port: app.port,
    strictPort: true,
    origin: `http://localhost:${app.port}`,
    hmr: {
      host: 'localhost',
      port: app.port,
      protocol: 'ws',
      clientPort: app.port
    }
  },
  build: {
    outDir: `../../dist/${app.id}`
  }
})
