import { computed, readonly, ref, type Ref } from 'vue'
import type { AuthState, AuthStatus, User } from '../types'

/**
 * Сессия не в модульных ref: при HMR ремоута общий `core` может переисполниться,
 * и новые ref(false) «сбрасывали» бы хост (Pinia + v-if на шапке/меню).
 * Одна пара ref на globalThis переживает переисполнение модуля в dev.
 */
type AuthRefs = { [K in keyof AuthState]: Ref<AuthState[K]> }

declare global {
  var __microfront_core_auth__: AuthRefs | undefined
}

function getAuthRefs(): AuthRefs {
  if (!globalThis.__microfront_core_auth__) {
    globalThis.__microfront_core_auth__ = {
      isAuthenticated: ref(false),
      user: ref<User | null>(null),
      accessToken: ref<string | null>(null)
    }
  }
  return globalThis.__microfront_core_auth__
}

const {
  isAuthenticated: isAuthenticatedRef,
  user: userRef,
  accessToken: accessTokenRef
} = getAuthRefs()

const viteEnv = (import.meta as { env?: Record<string, string | undefined> }).env
const explicitBaseUrl = viteEnv?.VITE_AUTH_BASE_URL
const defaultBaseUrl = viteEnv?.DEV ? 'http://localhost:4000' : ''
const authBaseUrl = (explicitBaseUrl ?? defaultBaseUrl).replace(/\/+$/, '')

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function toApiUrl(path: string): string {
  return authBaseUrl ? `${authBaseUrl}${path}` : path
}

async function readErrorMessage(res: Response): Promise<string> {
  try {
    const data: unknown = await res.json()
    if (isRecord(data) && typeof data.message === 'string' && data.message.length > 0) {
      return data.message
    }
  } catch {
    /* ignore */
  }
  return res.statusText || `HTTP ${res.status}`
}

function mapUser(value: unknown): User | null {
  if (!isRecord(value)) return null
  if (typeof value.id !== 'string') return null
  if (typeof value.name !== 'string') return null
  if (typeof value.email !== 'string') return null

  return {
    id: value.id,
    email: value.email,
    name: value.name,
    bitrix_id: typeof value.bitrix_id === 'string' ? value.bitrix_id : undefined,
    ldap: typeof value.ldap === 'string' ? value.ldap : undefined,
    short_name: typeof value.short_name === 'string' ? value.short_name : undefined,
    photo: typeof value.photo === 'string' ? value.photo : undefined,
    publisher: typeof value.publisher === 'string' ? value.publisher : undefined,
    roles: Array.isArray(value.roles)
      ? value.roles
          .filter((role): role is Record<string, unknown> => isRecord(role))
          .map((role) => ({
            _id: typeof role._id === 'string' ? role._id : '',
            system_name:
              typeof role.system_name === 'string' ? role.system_name : '',
            role_name: typeof role.role_name === 'string' ? role.role_name : '',
            role_title:
              typeof role.role_title === 'string' ? role.role_title : ''
          }))
      : []
  }
}

async function fetchJwtToken(): Promise<string | null> {
  const tokenRes = await fetch(toApiUrl('/api/auth/refresh'), {
    method: 'GET',
    credentials: 'include'
  })
  if (!tokenRes.ok) return null

  const data = (await tokenRes.json()) as unknown
  if (!isRecord(data) || typeof data.token !== 'string' || data.token.length === 0) {
    return null
  }
  return data.token
}

export function getAccessToken(): string | null {
  return accessTokenRef.value
}

export function clearAuthSession() {
  isAuthenticatedRef.value = false
  userRef.value = null
  accessTokenRef.value = null
}

export function useCoreAuthSession() {
  return {
    user: readonly(userRef),
    isAuthenticated: computed(() => isAuthenticatedRef.value)
  }
}

export function getAuthStatus(): AuthStatus {
  return {
    isAuthenticated: isAuthenticatedRef.value,
    roles: userRef.value?.roles ?? []
  }
}

export async function fetchCurrentUser(): Promise<User | null> {
  const res = await fetch(toApiUrl('/api/me'), {
    credentials: 'include'
  })
  if (!res.ok) return null

  const data = (await res.json()) as unknown
  if (!isRecord(data) || !('user' in data)) return null
  return mapUser(data.user)
}

export async function refreshSession(): Promise<boolean> {
  try {
    const currentUser = await fetchCurrentUser()
    if (!currentUser) {
      clearAuthSession()
      return false
    }

    userRef.value = currentUser
    accessTokenRef.value = await fetchJwtToken()
    isAuthenticatedRef.value = true
    return true
  } catch {
    clearAuthSession()
    return false
  }
}

export function useAuth() {
  const sessionStore = useCoreAuthSession()

  async function login(credentials: { email: string; password: string }) {
    const res = await fetch(toApiUrl('/api/auth/login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(credentials)
    })

    if (!res.ok) {
      throw new Error(await readErrorMessage(res))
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
      await fetch(toApiUrl('/api/auth/logout'), {
        method: 'POST',
        credentials: 'include'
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
