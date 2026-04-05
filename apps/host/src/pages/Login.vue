<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()

const email = ref('test@test.com')
const password = ref('yCHOjgKhp8')
const save = ref(true)
const error = ref('')
const loading = ref(false)

function normalizeRedirect(value: unknown) {
  if (typeof value !== 'string' || value.length === 0) return '/'
  return value.startsWith('/') ? value : '/'
}

async function onSubmit() {
  error.value = ''
  loading.value = true
  try {
    const emailStr = email.value.trim()
    const passwordStr = password.value
    await auth.login({ email: emailStr, password: passwordStr })

    await nextTick()
    await router.replace(normalizeRedirect(route.query.redirect))
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Ошибка входа'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <v-container fluid class="d-flex flex-column h-100">
    <v-card class="w-25 ma-auto">
      <v-card-text>
        <v-form @submit.prevent="onSubmit">
          <v-card-title></v-card-title>
          <v-text-field
            v-model="email"
            type="email"
            placeholder="Email"
            label="Email"
            required
          />
          <v-text-field
            v-model="password"
            type="password"
            placeholder="Пароль"
            label="Пароль"
            required
          />
          <v-checkbox v-model="save" label="Запомнить меня" />
          <p v-if="error">{{ error }}</p>
          <v-btn type="submit" :disabled="loading">
            {{ loading ? 'Вход...' : 'Войти' }}
          </v-btn>
        </v-form>
        <p class="text-caption text-medium-emphasis mt-4">
          Локальная разработка: поднимите API (например
          <code>yarn workspace server dev</code>) и настройте URL в клиенте.
        </p>
      </v-card-text>
    </v-card>
  </v-container>
</template>
