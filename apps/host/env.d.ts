/// <reference types="vite/client" />

declare module 'virtual:mf-remotes' {
  import type { ResolvedAppConfig } from 'core/types'

  export const REMOTES: ResolvedAppConfig[]
  export function loadRemoteEntry(appId: string): Promise<unknown>
}
