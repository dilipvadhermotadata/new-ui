import { defineStore } from 'pinia'
import { getFieldMappingApi } from './api'
import { isLoggedIn } from '@utils/auth'
import Constants from '@constants'

export const useFieldMappingStore = defineStore('fieldMapping', {
  state: () => ({
    fieldMapping: {}, // { [moduleName]: [...] }
  }),
  getters: {
    getFieldMapping: (state) => (moduleName) => state.fieldMapping[moduleName] || [],
    // Specific getter for request field mapping to match Vue 2 functionality
    requestFieldMapping: (state) => state.fieldMapping[Constants.REQUEST] || [],
  },
  actions: {
    async init(moduleName) {
      if (isLoggedIn()) {
        await this.fetch(moduleName)
      }
    },
    async fetch(moduleName, opts = {}) {
      const { force, ...params } = opts
      if (this.fieldMapping[moduleName] && !force) return this.fieldMapping[moduleName]
      const data = await getFieldMappingApi(moduleName, params)
      this.fieldMapping[moduleName] = Object.freeze(data)
      return data
    },
    // Alias method to match Vue 2 FieldMappingMethods functionality
    async requestFieldMappingFetch(params = {}) {
      return await this.fetch(Constants.REQUEST, params)
    },
    destroy() {
      this.fieldMapping = {}
    },
  },
})
