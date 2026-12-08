import { defineStore } from 'pinia'
import { getMspApi } from './api'
import { isLoggedIn } from '@utils/auth'

export const useMspConfigStore = defineStore('mspConfig', {
  state: () => ({
    config: {},
  }),
  getters: {
    enableMsp: (state) => state.config.enableMsp,
  },
  actions: {
    async init() {
      if (isLoggedIn()) {
        await this.fetch()
      }
    },
    async fetch() {
      const data = await getMspApi()
      this.config = data
      return data
    },
    destroy() {
      // perform state clean up here when user is logged out
      this.config = {}
    },
  },
})
