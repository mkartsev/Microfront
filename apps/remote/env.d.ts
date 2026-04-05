/// <reference types="vite/client" />
/// <reference types="vuetify" />

import 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
  }
}
