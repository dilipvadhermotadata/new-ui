import { defineStore } from 'pinia'
import { getSoftwareLicenseTypesApi } from './api'
import { isLoggedIn } from '@utils/auth'

let _inFlight = null

export const useSoftwareLicenseTypeStore = defineStore('softwareLicenseType', {
  state: () => ({
    softwareLicenseTypes: [],
  }),
  getters: {
    softwareLicenseTypeOptions: (state) =>
      state.softwareLicenseTypes.map((t) => ({
        ...t,
        key: t.id,
        id: t.id,
        value: t.id,
        text: t.name,
        label: t.name,
        systemName: t.systemName,
        archived: t.archived,
      })),
  },
  actions: {
    async init() {
      if (isLoggedIn()) {
        await this.fetch()
      }
    },
    async fetch(opts = {}) {
      const { force } = opts
      if (this.softwareLicenseTypes.length && !force) {
        return this.softwareLicenseTypes
      }
      if (_inFlight) return _inFlight
      _inFlight = getSoftwareLicenseTypesApi({})
        .then(({ items }) => {
          this.softwareLicenseTypes = Object.freeze(items)
          return items
        })
        .finally(() => {
          _inFlight = null
        })
      return _inFlight
    },
    destroy() {
      this.softwareLicenseTypes = []
      _inFlight = null
    },
  },
})
