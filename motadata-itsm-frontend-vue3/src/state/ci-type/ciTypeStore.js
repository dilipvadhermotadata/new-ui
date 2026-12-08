import { defineStore } from 'pinia'
import { getCITypeApi } from './api'
import { isLoggedIn } from '@utils/auth'
import { useLicenseStore } from '../license'
import Constants from '@constants'

let _lastLoggedIn

export const useCiTypeStore = defineStore('ciType', {
  state: () => ({
    ciTypes: [],
  }),
  getters: {
    // The getter is simple, so it can be defined directly.
    // For more complex getters, you can add them here.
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
      if (this.ciTypes.length && !force && !loginChanged) return
      if (useLicenseStore().availableModules.indexOf(Constants.CMDB) >= 0) {
        const data = await getCITypeApi()
        this.ciTypes = Object.freeze(data)
      }
      _lastLoggedIn = currentLoggedIn
    },
    destroy() {
      this.ciTypes = []
      _lastLoggedIn = undefined
    },
  },
})
