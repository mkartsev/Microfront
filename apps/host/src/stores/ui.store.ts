import { ref } from 'vue'
import { defineStore } from 'pinia'

const THEME_STORAGE_KEY = 'microfront:theme'
const APPEARANCE_STORAGE_KEY = 'microfront:appearance'

export type UiThemeName = 'light' | 'dark'
export type UiAppearanceName = 'eksmo' | 'ast'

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

export function readStoredUiAppearance(): UiAppearanceName | null {
  if (typeof localStorage === 'undefined') return null
  try {
    const v = localStorage.getItem(APPEARANCE_STORAGE_KEY)
    return v as UiAppearanceName | null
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

function writeStoredUiAppearance(value: UiAppearanceName): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(APPEARANCE_STORAGE_KEY, value)
  } catch {
    // ignore errors
  }
}

const initialTheme = readStoredUiTheme() ?? 'light'
const initialAppearance = readStoredUiAppearance() ?? 'eksmo'

export const useUiStore = defineStore('ui', () => {
  const theme = ref<string>(initialTheme)
  const appearance = ref<string>(initialAppearance)
  const loading = ref(false)

  function setUiTheme(value: UiThemeName) {
    writeStoredUiTheme(value)
  }

  function setUiAppearance(value: UiAppearanceName) {
    writeStoredUiAppearance(value)
  }

  function setTheme(value: UiThemeName) {
    theme.value = value
    setUiTheme(value)
  }

  function setAppearance(value: UiAppearanceName) {
    appearance.value = value
    setUiAppearance(value)
  }

  function setLoading(value: boolean) {
    loading.value = value
  }

  return {
    theme,
    appearance,
    loading,
    setTheme,
    setAppearance,
    setLoading
  }
})
