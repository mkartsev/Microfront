import { ref } from 'vue'
import { defineStore } from 'pinia'

const THEME_STORAGE_KEY = 'microfront:theme'

export type UiThemeName = 'light' | 'dark'

// Для инициализации Vuetify до mount (см. main.ts)
export function readStoredUiTheme(): UiThemeName | null {
  if (typeof localStorage === 'undefined') return null
  try {
    const v = localStorage.getItem(THEME_STORAGE_KEY)
    return v as UiThemeName | null
  } catch {
    return null
  }
}

function writeStoredUiTheme(value: UiThemeName): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(THEME_STORAGE_KEY, value)
  } catch {
    // ignore errors
  }
}

const initialTheme = readStoredUiTheme() ?? 'light'

export const useUiStore = defineStore('host:ui', () => {
  const theme = ref<string>(initialTheme)
  const loading = ref(false)

  function setUiTheme(value: UiThemeName) {
    writeStoredUiTheme(value)
  }

  function setTheme(value: UiThemeName) {
    theme.value = value
    setUiTheme(value)
  }

  function setLoading(value: boolean) {
    loading.value = value
  }

  return {
    theme,
    loading,
    setTheme,
    setLoading
  }
})
