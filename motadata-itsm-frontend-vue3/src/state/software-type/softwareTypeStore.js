import { defineStore } from 'pinia'
import { fetchSoftwareTypeApi } from './api'
import { isLoggedIn } from '@utils/auth'
import Constants from '@constants'

export const useSoftwareTypeStore = defineStore('softwareType', {
  state: () => ({
    softwareTypes: [],
  }),
  getters: {
    softwareTypeOptions: (state) =>
      state.softwareTypes.map((p) => ({
        key: p.id,
        id: p.id,
        value: p.id,
        text: p.name,
        label: p.name,
        systemName: p.systemName,
        archived: p.archived,
      })),
  },
  actions: {
    async init() {
      if (isLoggedIn()) {
        await this.fetch()
      }
    },
    async fetch(opts = {}) {
      const { force, ...params } = opts
      if (this.softwareTypes.length && !force) return
      const data = await fetchSoftwareTypeApi({ ...(params || {}), archived: true })
      this.softwareTypes = Object.freeze(data)
      return data
    },
    destroy() {
      this.softwareTypes = []
    },
  },
})
