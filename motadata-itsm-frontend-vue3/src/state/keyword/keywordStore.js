import { defineStore } from 'pinia'
import { getKeywordsApi } from './api'

export const useKeywordStore = defineStore('keyword', {
  state: () => ({
    keywords: {}, // { [moduleName]: data }
  }),

  getters: {
    getKeywordsByModule: (state) => (moduleName) => {
      return state.keywords[moduleName] || {}
    },
  },

  actions: {
    async fetch(moduleName, params) {
      const data = await getKeywordsApi(moduleName, false, params)
      this.keywords[moduleName] = Object.freeze(data)
    },

    async fetchResponseTemplateKeywords(moduleName) {
      const data = await getKeywordsApi(moduleName, true)
      this.keywords[moduleName] = Object.freeze(data)
    },

    destroy(moduleName) {
      if (this.keywords[moduleName]) {
        delete this.keywords[moduleName]
      }
    },
  },
})
