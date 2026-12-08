import { defineStore } from 'pinia'
import { getUrgenciesApi } from './api'
import { isLoggedIn } from '@utils/auth'

let _lastLoggedIn

export const useUrgencyStore = defineStore('urgency', {
  state: () => ({
    urgencies: [],
  }),
  getters: {
    urgencyOptions(state) {
      return state.urgencies.map((p) => ({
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
      if (this.urgencies.length && !force && !loginChanged) return
      const data = await getUrgenciesApi(params)
      this.urgencies = data
      _lastLoggedIn = currentLoggedIn
      return data
    },
    destroy() {
      this.urgencies = []
      _lastLoggedIn = undefined
    },
  },
})
