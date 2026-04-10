import { defineStore } from 'pinia'
// Используй префис с айди приложения для названия ремоута
export const useAppStore = defineStore('remote:app', {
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
