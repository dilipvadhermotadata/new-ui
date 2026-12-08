import { defineStore } from 'pinia'
import { getProjectTypeApi } from './api'

export const useProjectTypeStore = defineStore('projectType', {
  state: () => ({
    projectTypes: [],
    isProjectTypeLoaded: false,
  }),
  getters: {
    projectTypeOptions: (state) => state.projectTypes,
    isProjectTypeLoadedOption: (state) => state.isProjectTypeLoaded,
  },
  actions: {
    async init() {},
    async fetch(opts = {}) {
      const { force, ...params } = opts
      if (this.projectTypes.length && !force) return
      const data = await getProjectTypeApi(true)
      this.projectTypes = Object.freeze(data)
      this.isProjectTypeLoaded = true
    },
    destroy() {
      this.projectTypes = []
      this.isProjectTypeLoaded = false
    },
  },
})
