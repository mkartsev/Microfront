import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vuetify from 'vite-plugin-vuetify'
import { federation } from '@module-federation/vite'
import { federationVuePlugin } from 'core/plugins/federation-vue'
import { remotes } from 'core/remotes'
import type { AppConfig } from 'core/types'

const vuetifySettingsPath = fileURLToPath(
  new URL('../../packages/ui/plugins/settings.scss', import.meta.url)
)

const hostDir = fileURLToPath(new URL('.', import.meta.url))

function envKeyRemoteEntry(appId: string): string {
  return `VITE_REMOTE_${appId.replace(/[^a-zA-Z0-9]+/g, '_').toUpperCase()}`
}

/**
 * id из apps.manifest.json; URL remoteEntry в stage/prod: `VITE_REMOTE_<ID>` (полный URL).
 * Dev (`mode` dev|development): localhost:<port> из манифеста.
 */
function remoteEntryUrl(
  env: Record<string, string>,
  app: AppConfig,
  mode: string
): string {
  const isLocalDev = mode === 'development' || mode === 'dev'
  if (isLocalDev) {
    return `http://localhost:${app.port}/remoteEntry.js`
  }

  const url = env[envKeyRemoteEntry(app.id)]?.trim()
  if (url) return url

  const key = envKeyRemoteEntry(app.id)
  throw new Error(
    `[host] Сборка mode="${mode}": задайте ${key} — полный URL remoteEntry.js для ремоута "${app.id}".`
  )
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, hostDir, 'VITE_')

  return {
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      }
    },
    plugins: [
      federationVuePlugin('mf-host'),
      vuetify({
        autoImport: true,
        styles: {
          configFile: vuetifySettingsPath
        }
      }),
      federation({
        name: 'host',
        hostInitInjectLocation: 'entry',
        remotes: Object.fromEntries(
          remotes.map((app) => [
            app.id,
            {
              type: 'module',
              name: app.id,
              entry: remoteEntryUrl(env, app, mode)
            }
          ])
        ),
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
      port: 3000,
      strictPort: true,
      /**
       * Кэш optimizeDeps (node_modules/.vite) общий для воркспейса; когда ремоут
       * впервые догоняет зависимости, запись в .vite не должна дергать полный reload хоста.
       */
      watch: {
        ignored: ['**/node_modules/.vite/**']
      }
    },
    build: {
      outDir: 'dist'
    }
  }
})
