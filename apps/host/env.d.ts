/// <reference types="vite/client" />

import 'vue-router'

interface ImportMetaEnv {
  readonly VITE_API_URL?: string
  readonly VITE_AUTH_BASE_URL?: string
}

declare module 'remote/entry'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
  }
}
