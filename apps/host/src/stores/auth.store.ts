import { computed } from 'vue'
import { defineStore } from 'pinia'
import { useAuth } from 'core/auth'

// Это только фасад над core/auth для UI хоста и DevTools
// Не надо его использовать в компонентах хоста и тем более импортировать в remotes
// Используй useAuth() из core/auth
export const useAuthStore = defineStore('host:auth', () => {
  const auth = useAuth()

  const user = computed(() => auth.user.value)
  const isAuthenticated = computed(() => auth.isAuthenticated.value)

  return {
    user,
    isAuthenticated
  }
})
