import { watch } from 'vue'
import { defineStore } from 'pinia'
import { syncCurrentUser, useAuth, useCoreAuthSession } from 'core/auth'
import type { User } from 'core/types'

// Фасад над core/auth для Pinia/DevTools и шаблонов хоста
// Источник правды - модуль ядра
export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as User | null,
    isAuthenticated: false,
    _syncInitialized: false
  }),
  getters: {
    userName: (state) => state.user?.name ?? '',
    userShortName: (state) => state.user?.short_name ?? ''
  },
  actions: {
    syncFromCore() {
      const session = useCoreAuthSession()
      this.user = session.user.value
      this.isAuthenticated = Boolean(session.isAuthenticated.value)
    },
    initSync() {
      if (this._syncInitialized) return
      this._syncInitialized = true

      const session = useCoreAuthSession()
      watch(
        session.user,
        (nextUser) => {
          this.user = nextUser
        },
        { immediate: true }
      )
      watch(
        session.isAuthenticated,
        (next) => {
          this.isAuthenticated = Boolean(next)
        },
        { immediate: true }
      )
    },
    async login(payload: { email: string; password: string }) {
      this.initSync()
      const auth = useAuth()
      await auth.login(payload)
    },
    async logout() {
      this.initSync()
      const auth = useAuth()
      await auth.logout()
    },
    async refresh() {
      this.initSync()
      const auth = useAuth()
      return auth.refresh()
    },
    async syncUser() {
      this.initSync()
      return syncCurrentUser()
    }
  }
})
