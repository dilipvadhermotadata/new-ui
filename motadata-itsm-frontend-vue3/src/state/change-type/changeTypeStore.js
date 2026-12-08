import { defineStore } from 'pinia'
import { getChangeTypeApi } from './api'
import { isLoggedIn } from '@utils/auth'

export const useChangeTypeStore = defineStore('changeType', {
  state: () => ({
    changeTypes: [],
    isChangeTypeLoaded: false,
  }),
  getters: {
    changeTypeOptions: (state) => state.changeTypes,
    changeTypeColorsMap: (state) => {
      const typeMap = {}
      state.changeTypes.forEach((t) => {
        typeMap[t.id] = t.color
      })
      return typeMap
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
      if (this.changeTypes.length && !force) return
      const data = await getChangeTypeApi(true)
      this.changeTypes = Object.freeze(data)
      this.isChangeTypeLoaded = true
    },
    destroy() {
      this.changeTypes = []
      this.isChangeTypeLoaded = false
    },
  },
})
