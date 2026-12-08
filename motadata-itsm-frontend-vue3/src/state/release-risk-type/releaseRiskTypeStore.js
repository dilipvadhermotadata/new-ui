import { defineStore } from 'pinia'
import { getReleaseRiskTypeApi } from './api'

export const useReleaseRiskTypeStore = defineStore('releaseRiskType', {
  state: () => ({
    releaseReleaseRiskTypes: [],
    isReleaseRiskTypeLoaded: false,
  }),
  getters: {
    releaseReleaseRiskTypeOptions: (state) => state.releaseReleaseRiskTypes,
    isReleaseRiskTypeLoadedOption: (state) => state.isReleaseRiskTypeLoaded,
  },
  actions: {
    async fetch() {
      const data = await getReleaseRiskTypeApi(true)
      this.releaseReleaseRiskTypes = Object.freeze(data)
      this.isReleaseRiskTypeLoaded = true
    },
    destroy() {
      this.releaseReleaseRiskTypes = []
      this.isReleaseRiskTypeLoaded = false
    },
  },
})
