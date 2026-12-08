import { defineStore } from 'pinia'
import { fetchSourceApi } from './api'
import { isLoggedIn } from '@utils/auth'

let _lastLoggedIn

export const useSourceStore = defineStore('source', {
  state: () => ({
    sources: [],
  }),
  getters: {
    sourceOptions(state) {
      return state.sources.map((p) => ({
        key: p.id,
        id: p.id,
        value: p.id,
        text: p.name,
        label: p.name,
        systemName: p.systemName,
        archived: p.archived,
      }))
    },
  },
  actions: {
    async init() {
      if (isLoggedIn()) {
        await this.fetch()
      }
    },
    async fetch(opts = {}) {
      const { force, ...params } = opts
      const currentLoggedIn = isLoggedIn()
      const loginChanged = _lastLoggedIn !== undefined && _lastLoggedIn !== currentLoggedIn
      if (this.sources.length && !force && !loginChanged) return this.sources
      const data = await fetchSourceApi({ ...(params || {}), archived: true })
      this.sources = Object.freeze(data)
      _lastLoggedIn = currentLoggedIn
      return data
    },
    destroy() {
      this.sources = []
      _lastLoggedIn = undefined
    },
  },
})
