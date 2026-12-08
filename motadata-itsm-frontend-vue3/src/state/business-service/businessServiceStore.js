import { defineStore } from 'pinia'
import { getBusinessServiceApi } from './api'

export const useBusinessServiceStore = defineStore('businessService', {
  state: () => ({
    services: [],
    fetching: false,
    loaded: false,
  }),
  getters: {
    businessServiceOptions(state) {
      return state.services
    },
    isBusinessServiceLoaded(state) {
      return state.loaded
    },
  },
  actions: {
    async fetch() {
      this.fetching = true
      try {
        const data = await getBusinessServiceApi(true)
        this.services = Object.freeze(data)
        this.loaded = true
      } finally {
        this.fetching = false
      }
    },
    /**
     * destroy all states when user is logged out
     */
    destroy() {
      this.services = []
      this.fetching = false
      this.loaded = false
    },
    resetState() {
      this.destroy()
    },
  },
})
