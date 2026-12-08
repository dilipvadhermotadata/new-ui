import { defineStore } from 'pinia'
import { isLoggedIn } from '@utils/auth'
import { getTimezoneApi } from './api'

export const useTimezoneStore = defineStore('timezone', {
  state: () => ({
    options: [],
  }),
  getters: {
    timezoneOptions: (state) => state.options,
  },
  actions: {
    async init() {
      if (isLoggedIn()) {
        await this.fetch()
      }
    },
    async fetch() {
      const data = await getTimezoneApi()
      this.options = Object.freeze(data)
      return data
    },
    destroy() {
      this.options = []
    },
  },
})
