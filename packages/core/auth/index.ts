import { computed, readonly, ref, type Ref } from 'vue'
import type { User } from '../types'
import dataManager from '../api'
import { setAccessToken } from './token'

export { getAccessToken } from './token'

/**
 * Сессия не в модульных ref: при HMR ремоута общий `core` может переисполниться.
 * Одна пара ref на globalThis переживает переисполнение модуля в dev.
 * Токен доступа — в [`token.ts`](./token.ts) (без импорта `core/api`).
 */
type AuthRefs = {
  isAuthenticated: Ref<boolean>
  user: Ref<User | null>
}

declare global {
  var __microfront_core_auth__: AuthRefs | undefined
}

function getAuthRefs(): AuthRefs {
  if (!globalThis.__microfront_core_auth__) {
    globalThis.__microfront_core_auth__ = {
      isAuthenticated: ref(false),
      user: ref<User | null>(null)
    }
  }
  return globalThis.__microfront_core_auth__
}

const { isAuthenticated: isAuthenticatedRef, user: userRef } = getAuthRefs()

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function mapUser(value: unknown): User | null {
  if (!isRecord(value)) return null

  return {
    id: String(value.id),
    email: String(value.email),
    name: String(value.name),
    bitrix_id: value.bitrix_id == null ? undefined : String(value.bitrix_id),
    ldap: value.ldap == null ? undefined : String(value.ldap),
    short_name: value.short_name == null ? undefined : String(value.short_name),
    photo: value.photo == null ? undefined : String(value.photo),
    publisher: value.publisher == null ? undefined : String(value.publisher),
    roles: Array.isArray(value.roles)
      ? value.roles
          .filter((role): role is Record<string, unknown> => isRecord(role))
          .map((role) => ({
            _id: String(role._id),
            system_name: String(role.system_name),
            role_name: String(role.role_name),
            role_title: String(role.role_title)
          }))
      : []
  }
}

async function fetchJwtToken(): Promise<string | null> {
  const response = await dataManager.get({
    url: '/api/auth/refresh',
    // указываем scope: 'auth' - так dataManager будет использовать url из VITE_AUTH_BASE_URL(задается на хосте)
    scope: 'auth',
    withCredentials: true
  })
  if (!response.success) return null
  const body = response.data as Record<string, unknown>
  if (typeof body.token === 'string') return body.token
  if (typeof body.access_token === 'string') return body.access_token
  return null
}

function clearAuthSession() {
  isAuthenticatedRef.value = false
  userRef.value = null
  setAccessToken(null)
}

function useCoreAuthSession() {
  return {
    user: readonly(userRef),
    isAuthenticated: computed(() => isAuthenticatedRef.value)
  }
}

async function fetchCurrentUser(): Promise<User | null> {
  const response = await dataManager.get({
    url: '/api/me',
    // указываем scope: 'auth' - так dataManager будет использовать url из VITE_AUTH_BASE_URL(задается на хосте)
    scope: 'auth',
    withCredentials: true
  })
  if (!response.success) return null
  const body = response.data as Record<string, unknown>
  if (!('user' in body) || body.user === undefined) return null
  return mapUser(body.user)
}

async function refreshSession(): Promise<boolean> {
  try {
    const currentUser = await fetchCurrentUser()
    if (!currentUser) {
      clearAuthSession()
      return false
    }

    userRef.value = currentUser
    setAccessToken(await fetchJwtToken())
    isAuthenticatedRef.value = true
    return true
  } catch {
    clearAuthSession()
    return false
  }
}

export function useAuth() {
  const sessionStore = useCoreAuthSession()

  async function login(credentials: {
    email: string
    password: string
    rememberMe?: boolean
  }) {
    const response = await dataManager.post({
      url: '/api/auth/login',
      data: credentials,
      // указываем scope: 'auth' - так dataManager будет использовать url из VITE_AUTH_BASE_URL(задается на хосте)
      scope: 'auth',
      withCredentials: true,
      headers: { 'Content-Type': 'application/json' }
    })

    if (!response.success) {
      throw new Error(response.errMsg || 'Login failed')
    }

    const refreshed = await refreshSession()
    if (!refreshed) {
      throw new Error('Login succeeded but session is unavailable')
    }
  }

  async function refresh(): Promise<boolean> {
    return refreshSession()
  }

  async function logout() {
    try {
      await dataManager.post({
        url: '/api/auth/logout',
        // указываем scope: 'auth' - так dataManager будет использовать url из VITE_AUTH_BASE_URL(задается на хосте)
        scope: 'auth',
        withCredentials: true
      })
    } catch {
      /* ignore */
    }
    clearAuthSession()
  }

  return {
    user: sessionStore.user,
    isAuthenticated: sessionStore.isAuthenticated,
    login,
    refresh,
    logout
  }
}
