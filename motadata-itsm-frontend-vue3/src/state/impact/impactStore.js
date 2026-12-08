import { defineStore } from 'pinia'
import { isLoggedIn } from '@utils/auth'
import { fetchImpactsApi } from './api'

let _lastLoggedIn

export const useImpactStore = defineStore('impact', {
  state: () => ({
    impacts: [],
  }),
  getters: {
    impactOptions(state) {
      return state.impacts.map((p) => ({
        default: p.default,
        color: p.color,
        key: p.id,
        text: p.name,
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
      if (this.impacts.length && !force && !loginChanged) return
      const data = await fetchImpactsApi(params)
      this.impacts = Object.freeze(data)
      _lastLoggedIn = currentLoggedIn
      return data
    },
    destroy() {
      this.impacts = []
      _lastLoggedIn = undefined
    },
  },
})
