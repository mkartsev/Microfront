import { computed } from 'vue'
import { defineStore } from 'pinia'
import { useAuth, useCoreAuthSession } from 'core/auth'

export const useAuthStore = defineStore('host:auth', () => {
  const session = useCoreAuthSession()
  const auth = useAuth()

  const user = computed(() => session.user.value)
  const isAuthenticated = computed(() => session.isAuthenticated.value)

  async function login(payload: { email: string; password: string }) {
    await auth.login(payload)
  }

  async function logout() {
    await auth.logout()
  }

  async function refresh() {
    return auth.refresh()
  }

  return {
    user,
    isAuthenticated,
    login,
    logout,
    refresh
  }
})
