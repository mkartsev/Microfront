import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import vuetify from 'vite-plugin-vuetify'
import { federation } from '@module-federation/vite'
import prefixer from 'postcss-prefix-selector'
import { federationVuePlugin } from 'core/plugins/federation-vue'
import { currentRemote, remotes } from 'core/remotes'

const here = fileURLToPath(new URL('.', import.meta.url))
const appFolderName = path.basename(path.resolve(here))
const app = currentRemote.value ?? remotes.find((entry) => entry.id === appFolderName)

if (!app) {
  throw new Error(`Приложение с id "${appFolderName}" не найдено в apps.manifest.json`)
}

const cssScopePrefix = `[data-remote="${app.id}"]`

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  css: {
    postcss: {
      plugins: [
        prefixer({
          prefix: cssScopePrefix,
          transform(prefix: string, selector: string) {
            if (
              selector.startsWith(prefix) ||
              selector === 'html' ||
              selector === 'body' ||
              selector === ':root'
            ) {
              return prefix
            }

            return `${prefix} ${selector}`
          }
        })
      ]
    }
  },
  plugins: [
    federationVuePlugin(`mf-remote-${app.id}`),
    vuetify({
      autoImport: true,
      styles: 'none'
    }),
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
    },
    /**
     * Первый запрос к federated entry иначе холодно собирает весь граф — возможны
     * «полная перезагрузка» в браузере и ощущение «ремоут пересобрался». Прогрев при
     * старте dev-сервера снижает это; см. также watch на хосте для .vite-кэша.
     */
    warmup: {
      clientFiles: ['./src/entry.ts']
    },
    watch: {
      ignored: ['**/node_modules/.vite/**']
    }
  },
  build: {
    outDir: 'dist'
  }
})
