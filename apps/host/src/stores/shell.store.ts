import { defineStore } from 'pinia'

const MIN_VISIBLE_MS = 320

export const useShellStore = defineStore('shell', {
  state: () => ({
    loading: false,
    message: '',
    _ticket: 0,
    _startedAt: 0
  }),
  actions: {
    start(message = 'Подключаем приложение...') {
      this._ticket += 1
      this.loading = true
      this.message = message
      this._startedAt = Date.now()
      return this._ticket
    },
    setMessage(message: string, ticket?: number) {
      if (ticket && ticket !== this._ticket) return
      this.message = message
    },
    async stop(ticket?: number) {
      if (ticket && ticket !== this._ticket) return
      if (!this.loading) return

      const elapsed = Date.now() - this._startedAt
      const wait = Math.max(0, MIN_VISIBLE_MS - elapsed)
      if (wait > 0) {
        await new Promise((resolve) => setTimeout(resolve, wait))
      }

      if (ticket && ticket !== this._ticket) return
      this.loading = false
      this.message = ''
    },
    reset(ticket?: number) {
      if (ticket && ticket !== this._ticket) return
      this.loading = false
      this.message = ''
    }
  }
})
