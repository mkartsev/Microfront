import type { SnackbarQueueMessage } from 'vuetify'
import type { SnackbarOptions } from 'core/types'
import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useAppStore = defineStore('host:app', () => {
  const snackbarMessages = ref<SnackbarQueueMessage[]>([])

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
    snackbarMessages,
    showSnackbar,
    showSuccess,
    showError,
    showWarning,
    showInfo
  }
})
