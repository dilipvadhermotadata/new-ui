import { defineStore } from 'pinia'

export const useLoadingStore = defineStore('loading', {
  state: () => ({
    loadingKeys: new Set(),
  }),

  getters: {
    isLoading: (state) => (key) => state.loadingKeys.has(key),
    any: (state) => state.loadingKeys.size > 0,
  },

  actions: {
    start(key) {
      this.loadingKeys.add(key)
    },
    end(key) {
      this.loadingKeys.delete(key)
    },
    reset() {
      this.loadingKeys = new Set()
    },
  },
})
