import { ref, type Ref } from 'vue'

/**
 * Токен доступа вынесен в модуль без импорта `core/api`,
 * чтобы `dataManager` мог вызывать `getAccessToken()` без цикла auth ↔ api.
 */
declare global {
  var __microfront_core_access_token__: Ref<string | null> | undefined
}

function accessTokenRef(): Ref<string | null> {
  if (!globalThis.__microfront_core_access_token__) {
    globalThis.__microfront_core_access_token__ = ref<string | null>(null)
  }
  return globalThis.__microfront_core_access_token__
}

export function getAccessToken(): string | null {
  return accessTokenRef().value
}

export function setAccessToken(token: string | null): void {
  accessTokenRef().value = token
}
