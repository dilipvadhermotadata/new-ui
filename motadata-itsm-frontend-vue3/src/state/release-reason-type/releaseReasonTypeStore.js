import { defineStore } from 'pinia'
import { getReleaseReasonTypeApi } from './api'

export const useReleaseReasonTypeStore = defineStore('releaseReasonType', {
  state: () => ({
    releaseReasonTypes: [],
    isReleaseReasonTypeLoaded: false,
  }),
  getters: {
    releaseReasonTypeOptions: (state) => state.releaseReasonTypes,
    isReleaseReasonTypeLoadedOption: (state) => state.isReleaseReasonTypeLoaded,
  },
  actions: {
    async fetch() {
      const data = await getReleaseReasonTypeApi(true)
      this.releaseReasonTypes = Object.freeze(data)
      this.isReleaseReasonTypeLoaded = true
    },
    destroy() {
      this.releaseReasonTypes = []
      this.isReleaseReasonTypeLoaded = false
    },
  },
})
