import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import * as api from '@/api'
import { ApiError } from '@/api/http'
import type { CsrfResponse, User } from '@/types'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const csrf = ref<CsrfResponse | null>(null)
  const ready = ref(false)
  const loading = ref(false)
  const error = ref('')

  const isAuthenticated = computed(() => user.value !== null)
  const isAdmin = computed(() => user.value?.role === 'ADMIN')

  async function refreshCsrf() {
    csrf.value = await api.getCsrf()
    return csrf.value
  }

  async function bootstrap() {
    if (ready.value) return
    try {
      await refreshCsrf()
      user.value = await api.me()
    } catch (cause) {
      if (!(cause instanceof ApiError) || cause.status !== 401) error.value = getErrorMessage(cause)
      user.value = null
    } finally {
      ready.value = true
    }
  }

  async function signIn(username: string, password: string) {
    loading.value = true
    error.value = ''
    try {
      const token = await refreshCsrf()
      user.value = await api.login(username, password, token)
      await refreshCsrf()
      return user.value
    } catch (cause) {
      user.value = null
      error.value = getErrorMessage(cause)
      throw cause
    } finally {
      loading.value = false
    }
  }

  async function signOut() {
    loading.value = true
    try {
      if (csrf.value) await api.logout(csrf.value)
    } finally {
      user.value = null
      csrf.value = null
      ready.value = true
      loading.value = false
      try {
        await refreshCsrf()
      } catch {
        // A fresh CSRF token is best effort after the session is cleared.
      }
    }
  }

  function clearUser() {
    user.value = null
  }

  return { user, csrf, ready, loading, error, isAuthenticated, isAdmin, bootstrap, signIn, signOut, clearUser, refreshCsrf }
})

function getErrorMessage(cause: unknown): string {
  return cause instanceof Error ? cause.message : '请求失败，请稍后重试'
}
