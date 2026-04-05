/// <reference types="vite/client" />

import 'vue-router'

declare module 'remote/entry'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
  }
}
