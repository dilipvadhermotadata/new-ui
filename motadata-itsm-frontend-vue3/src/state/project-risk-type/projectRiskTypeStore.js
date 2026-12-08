import { defineStore } from 'pinia'
import { getProjectRiskTypeApi } from './api'

export const useProjectRiskTypeStore = defineStore('projectRiskType', {
  state: () => ({
    projectRiskTypes: [],
    isProjectRiskTypeLoaded: false,
  }),
  getters: {
    projectRiskTypeOptions: (state) => state.projectRiskTypes,
    isProjectRiskTypeLoadedOption: (state) => state.isProjectRiskTypeLoaded,
  },
  actions: {
    async fetch() {
      const data = await getProjectRiskTypeApi(true)
      this.projectRiskTypes = Object.freeze(data)
      this.isProjectRiskTypeLoaded = true
    },
    destroy() {
      this.projectRiskTypes = []
      this.isProjectRiskTypeLoaded = false
    },
  },
})
