import { defineStore } from 'pinia'
import { fetchPrioritiesApi } from './api'
import { isLoggedIn } from '@utils/auth'

let _lastLoggedIn

export const usePriorityStore = defineStore('priority', {
  state: () => ({
    priorities: [],
  }),
  getters: {
    priorityOptions(state) {
      return state.priorities.map((p) => ({
        id: p.id,
        default: p.default,
        color: p.color,
        key: p.id,
        text: p.name,
        systemName: p.systemName,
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
      if (this.priorities.length && !force && !loginChanged) return
      const data = await fetchPrioritiesApi(params)
      this.priorities = data
      _lastLoggedIn = currentLoggedIn
    },
    destroy() {
      this.priorities = []
      _lastLoggedIn = undefined
    },
  },
})
