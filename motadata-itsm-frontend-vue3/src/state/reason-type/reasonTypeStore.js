import { defineStore } from 'pinia'
import { getReasonTypeApi } from './api'

export const useReasonTypeStore = defineStore('reasonType', {
  state: () => ({
    reasonTypes: [],
    isReasonTypeLoaded: false,
  }),
  getters: {
    reasonTypeOptions: (state) => state.reasonTypes,
    isReasonTypeLoadedOption: (state) => state.isReasonTypeLoaded,
  },
  actions: {
    async fetch() {
      const data = await getReasonTypeApi(true)
      this.reasonTypes = Object.freeze(data)
      this.isReasonTypeLoaded = true
    },
    destroy() {
      this.reasonTypes = []
      this.isReasonTypeLoaded = false
    },
  },
})
