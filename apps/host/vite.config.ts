import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import vuetify from 'vite-plugin-vuetify'
import { federation } from '@module-federation/vite'
import { federationVuePlugin } from 'core/plugins/federation-vue'
import { remotes } from 'core/remotes'

const vuetifySettingsPath = fileURLToPath(
  new URL('../../packages/ui/plugins/settings.scss', import.meta.url)
)

export default defineConfig({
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
            entry: `http://localhost:${app.port}/remoteEntry.js`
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
    strictPort: true
  },
  build: {
    outDir: '../../dist/host'
  }
})
