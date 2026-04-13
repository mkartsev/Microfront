import type { SnackbarQueueMessage } from 'vuetify'
import type { SnackbarOptions } from 'core/types'
import { useAuth } from 'core/auth'
import { ref } from 'vue'
import { defineStore } from 'pinia'

/** Сохранённый выбор пользователя; для Vuetify — `resolveSystemTheme` (и явный light/dark). */
export type UiThemePreference = 'light' | 'dark' | 'system'

export type UiThemeName = 'light' | 'dark'

const THEME_STORAGE_KEY = (userId: string): string => `microfront:theme:${userId}`

function isUiThemePreference(v: string | null): v is UiThemePreference {
  return v === 'light' || v === 'dark' || v === 'system'
}

/** Тема Vuetify (`light` / `dark`). Для `system` — по ОС (`prefers-color-scheme`) или `prefersDark`. */
export function resolveSystemTheme(
  pref: UiThemePreference,
  prefersDark?: boolean
): UiThemeName {
  if (pref === 'system') {
    if (typeof prefersDark === 'boolean') {
      return prefersDark ? 'dark' : 'light'
    }
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    }
    return 'light'
  }
  return pref
}

/** Для инициализации Vuetify до mount (см. main.ts). */
export function readThemeForUser(
  userId: string | null | undefined
): UiThemePreference | null {
  if (!userId || typeof localStorage === 'undefined') return null
  try {
    const v = localStorage.getItem(THEME_STORAGE_KEY(userId))
    return v != null && isUiThemePreference(v) ? v : null
  } catch {
    return null
  }
}

function saveThemeForUser(userId: string, value: UiThemePreference): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(THEME_STORAGE_KEY(userId), value)
  } catch {
    /* ignore */
  }
}

export const useAppStore = defineStore('host:app', () => {
  const auth = useAuth()
  const theme = ref<UiThemePreference>('system')
  const loading = ref(false)

  const snackbarMessages = ref<SnackbarQueueMessage[]>([])

  function setTheme(value: UiThemePreference) {
    theme.value = value
    const uid = auth.user.value?.id
    if (uid) saveThemeForUser(uid, value)
  }

  function setLoading(value: boolean) {
    loading.value = value
  }

  const addMessage = (message: SnackbarQueueMessage) => {
    snackbarMessages.value = [...snackbarMessages.value, message]
  }

  const showSnackbar = (text: string, options: SnackbarOptions = {}) => {
    addMessage({
      text,
      color: options.color ?? 'surface',
      timeout: options.timeout,
      transition: 'slide-y-reverse-transition',
      prependIcon: options.icon?.name,
      action: options.action ?? null,
      actionText: options.actionText ?? ''
    } as SnackbarQueueMessage)
  }

  const showSuccess = (text: string) => {
    showSnackbar(text, {
      color: 'success',
      icon: { name: 'circle-check', color: 'onSuccess' }
    })
  }

  const showError = (text: string) => {
    showSnackbar(text, {
      color: 'error',
      icon: { name: 'alert-circle', color: 'onError' }
    })
  }

  const showWarning = (text: string) => {
    showSnackbar(text, {
      color: 'warning',
      icon: { name: 'alert-triangle', color: 'onWarning' }
    })
  }

  const showInfo = (text: string) => {
    showSnackbar(text, {
      color: 'info',
      icon: { name: 'info-circle', color: 'onInfo' }
    })
  }

  return {
    theme,
    loading,
    snackbarMessages,
    setTheme,
    setLoading,
    showSnackbar,
    showSuccess,
    showError,
    showWarning,
    showInfo
  }
})
