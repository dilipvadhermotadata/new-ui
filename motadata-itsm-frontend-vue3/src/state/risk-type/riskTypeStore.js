import { defineStore } from 'pinia'
import { getRiskTypeApi } from './api'

export const useRiskTypeStore = defineStore('riskType', {
  state: () => ({
    riskTypes: [],
    isRiskTypeLoaded: false,
  }),
  getters: {
    riskTypeOptions: (state) => state.riskTypes,
    isRiskTypeLoadedOption: (state) => state.isRiskTypeLoaded,
  },
  actions: {
    async fetch() {
      const data = await getRiskTypeApi(true)
      this.riskTypes = Object.freeze(data)
      this.isRiskTypeLoaded = true
    },
    destroy() {
      this.riskTypes = []
      this.isRiskTypeLoaded = false
    },
  },
})
