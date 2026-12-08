import { defineStore } from 'pinia'
import { fetchTechniciansApi } from './api'
import { isLoggedIn } from '@utils/auth'
import { getRootTranslator } from '@utils/get-module-translator'
import { transformTechnicianPickerOptions } from '@data/user'
const _tc = getRootTranslator()

let _lastLoggedIn

export const useTechnicianStore = defineStore('technician', {
  state: () => ({
    users: [],
    total: null,
  }),
  getters: {
    technicianOptions(state) {
      return [
        {
          key: 0,
          id: 0,
          text: _tc('unassigned'),
          name: _tc('unassigned'),
          email: null,
          avatar: 'user',
          avatarType: 'icon',
          isTenant: false,
        },
      ].concat(state.users.map(transformTechnicianPickerOptions))
    },
    technician(state) {
      return (id) => {
        return state.users.find((t) => t.id === id) || {}
      }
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
      if (this.users.length && !force && !loginChanged) return
      const { users, total } = await fetchTechniciansApi(params)
      // Frozen so Vue skips reactive conversion of the whole directory — tenants run
      // 5k+ technicians, and the proxies dominated the JS heap. Read-only everywhere.
      this.users = Object.freeze(users)
      this.total = total
      _lastLoggedIn = currentLoggedIn
    },
    destroy() {
      this.users = []
      this.total = null
      _lastLoggedIn = undefined
    },
  },
})
