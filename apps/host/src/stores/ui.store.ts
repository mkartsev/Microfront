import { defineStore } from 'pinia'

export const useUiStore = defineStore('ui', {
  state: () => ({
    theme: 'light',
    appearance: 'light'
  }),
  getters: {
    getTheme: (state) => state.theme,
    getAppearance: (state) => state.appearance
  },
  actions: {
    setTheme(theme: string) {
      this.theme = theme
    },
    setAppearance(appearance: string) {
      this.appearance = appearance
    }
  }
})
