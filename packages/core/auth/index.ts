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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function mapPortalUser(value: unknown): User | null {
  if (!isRecord(value)) return null
  if (typeof value.name !== 'string') return null

  const bitrixId = typeof value.bitrix_id === 'string' ? value.bitrix_id : ''
  const roleItems = Array.isArray(value.roles)
    ? (value.roles.filter((role) => isRecord(role)) as Array<
        Record<string, unknown>
      >)
    : []

  return {
    id: bitrixId || '0',
    email: '',
    name: value.name,
    short_name:
      typeof value.short_name === 'string' ? value.short_name : undefined,
    bitrix_id: bitrixId || undefined,
    ldap: typeof value.ldap === 'string' ? value.ldap : undefined,
    photo: typeof value.photo === 'string' ? value.photo : undefined,
    publisher:
      typeof value.publisher === 'string' ? value.publisher : undefined,
    roles: roleItems.map((role) => ({
      _id: typeof role._id === 'string' ? role._id : '',
      system_name: typeof role.system_name === 'string' ? role.system_name : '',
      role_name: typeof role.role_name === 'string' ? role.role_name : '',
      role_title: typeof role.role_title === 'string' ? role.role_title : ''
    }))
  }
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
  const token = accessTokenRef.value
  const authHeaders =
    token !== null && token.length > 0
      ? { Authorization: `Bearer ${token}` }
      : undefined

  const portalRes = await fetch('/user-data', {
    credentials: 'include',
    headers: authHeaders
  })
  if (portalRes.ok) {
    const portalData = (await portalRes.json()) as unknown
    const portalUser = mapPortalUser(portalData)
    if (portalUser) return portalUser
  }

  const res = await fetch('/api/auth/me', {
    credentials: 'include',
    headers: authHeaders
  })
  if (!res.ok) return null
  return (await res.json()) as User
}

export async function syncCurrentUser(): Promise<User | null> {
  const currentUser = await fetchCurrentUser()
  userRef.value = currentUser
  return currentUser
}

export async function refreshSession(): Promise<boolean> {
  try {
    const res = await fetch('/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include'
    })

    if (!res.ok) {
      clearAuthSession()
      return false
    }

    const data = (await res.json()) as unknown
    if (!isRecord(data)) {
      clearAuthSession()
      return false
    }

    if (
      'accessToken' in data &&
      data.accessToken !== null &&
      typeof data.accessToken !== 'string'
    ) {
      clearAuthSession()
      return false
    }
    accessTokenRef.value =
      typeof data.accessToken === 'string' && data.accessToken.length > 0
        ? data.accessToken
        : null

    if ('user' in data) {
      if (data.user === null) {
        userRef.value = null
      } else if (isRecord(data.user)) {
        userRef.value = data.user as unknown as User
      } else {
        clearAuthSession()
        return false
      }
    }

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
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
      credentials: 'include'
    })

    const data = (await res.json()) as unknown
    if (!res.ok) {
      const message =
        isRecord(data) && typeof data.error === 'string'
          ? data.error
          : isRecord(data) && typeof data.message === 'string'
            ? data.message
            : 'Login failed'
      throw new Error(message)
    }
    if (!isRecord(data)) throw new Error('Invalid response')

    if (typeof data.accessToken === 'string') {
      accessTokenRef.value = data.accessToken
    } else {
      accessTokenRef.value = null
    }

    isAuthenticatedRef.value = true

    if (data.user === null) {
      userRef.value = null
    } else if (isRecord(data.user)) {
      userRef.value = data.user as unknown as User
    }

    try {
      await syncCurrentUser()
    } catch {
      /* keep login user from body if profile fetch fails */
    }
  }

  async function refresh(): Promise<boolean> {
    return refreshSession()
  }

  async function logout() {
    try {
      await fetch('/api/auth/logout', {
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
