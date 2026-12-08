import { defineStore } from 'pinia'
import { getAssetsApi } from './api'
import { isLoggedIn } from '@utils/auth'
import { useLicenseStore } from '../license'
import Constants from '@constants'

let _lastLoggedIn

export const useAssetTypeStore = defineStore('assetType', {
  state: () => ({
    assetTypes: [],
  }),
  getters: {
    assetTypeOptions(state) {
      return state.assetTypes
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
      if (this.assetTypes.length && !force && !loginChanged) return
      if (useLicenseStore().availableModules.includes(Constants.ASSET)) {
        const data = await getAssetsApi(params)
        this.assetTypes = Object.freeze(data)
      }
      _lastLoggedIn = currentLoggedIn
    },
    destroy() {
      this.assetTypes = []
      _lastLoggedIn = undefined
    },
  },
})
