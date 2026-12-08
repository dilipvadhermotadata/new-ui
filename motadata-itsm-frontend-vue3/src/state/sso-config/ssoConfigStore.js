import { defineStore } from 'pinia'
import { getSsoConfigApi } from './api'

export const useSsoConfigStore = defineStore('ssoConfig', {
  state: () => ({
    ssoConfig: {},
  }),
  getters: {
    ssoConfigOptions(state) {
      return state.ssoConfig
    },
  },
  actions: {
    async init() {
      await this.fetch()
    },
    async fetch(params) {
      const data = await getSsoConfigApi(true)
      this.ssoConfig = Object.freeze(data)
      return data
    },
    destroy() {
      this.ssoConfig = {}
    },
  },
})
