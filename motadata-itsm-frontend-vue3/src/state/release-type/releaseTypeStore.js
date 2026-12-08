import { defineStore } from 'pinia'
import { getReleaseTypeApi } from './api'

export const useReleaseTypeStore = defineStore('releaseType', {
  state: () => ({
    releaseTypes: [],
    isReleaseTypeLoaded: false,
  }),
  getters: {
    releaseTypeOptions: (state) => state.releaseTypes,
    isReleaseTypeLoadedOption: (state) => state.isReleaseTypeLoaded,
  },
  actions: {
    async fetch() {
      const data = await getReleaseTypeApi(true)
      this.releaseTypes = Object.freeze(data)
      this.isReleaseTypeLoaded = true
    },
    destroy() {
      this.releaseTypes = []
      this.isReleaseTypeLoaded = false
    },
  },
})
