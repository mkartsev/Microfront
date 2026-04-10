/// <reference types="vite/client" />
/// <reference types="vuetify" />

import 'vue-router'

interface ImportMetaEnv {
  readonly VITE_API_URL?: string
}

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
  }
}
