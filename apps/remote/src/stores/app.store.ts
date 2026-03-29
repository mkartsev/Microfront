import { defineStore } from 'pinia'

export const useAppStore = defineStore('remoteApp', {
  state: () => ({
    counter: 0
  }),
  getters: {
    getCount: (state) => state.counter
  },
  actions: {
    increment() {
      this.counter += 1
    },
    decrement() {
      this.counter -= 1
    }
  }
})
