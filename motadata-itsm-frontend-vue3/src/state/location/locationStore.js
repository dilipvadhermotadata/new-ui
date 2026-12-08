import { defineStore } from 'pinia'
import { isLoggedIn } from '@utils/auth'
import { getLocationsApi, searchLocationsApi } from './api'
import { lookupCacheStore } from '@/state/_lookup-cache'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import { getHierarchyConfigApi } from '@components/layouts/hierarchy-config/hierarchy-api'
import Constants from '@constants'

let _lastLoggedIn

// Archived locations aren't in the tree, so every row showing one used to fire its own request.
export const useLocationLookupStore = defineStore(
  'locationLookup',
  lookupCacheStore((filter, limit, offset, params) =>
    searchLocationsApi(
      { quals: [buildRelationalQualificationStructure('id', 'in', filter.ids, 'long', 'db')] },
      limit,
      offset,
      params
    )
  )
)

export const useLocationStore = defineStore('location', {
  state: () => ({
    locations: [],
  }),
  getters: {
    locationOptions: (state) => state.locations,
  },
  actions: {
    async init() {
      if (isLoggedIn()) {
        await this.fetch()
      }
    },
    async fetch(opts = {}) {
      // Hierarchy config drives only-leaf-node-selectable in the pickers; hydrate it
      // here so it is available outside the admin drawer. Must run before the cached
      // early-return below, or a warm location cache would leave the config empty.
      const locationConfigStore = useLocationConfigStore()
      if (!locationConfigStore.locationConfig.id) {
        locationConfigStore.fetchConfig()
      }

      const { force, ...params } = opts
      if (force) useLocationLookupStore().invalidate()
      const currentLoggedIn = isLoggedIn()
      const loginChanged = _lastLoggedIn !== undefined && _lastLoggedIn !== currentLoggedIn
      if (this.locations.length && !force && !loginChanged) return
      const data = await getLocationsApi(false, params)
      this.locations = Object.freeze(data)
      _lastLoggedIn = currentLoggedIn
      return data
    },
    destroy() {
      this.locations = []
      _lastLoggedIn = undefined
    },
  },
})

export const useLocationConfigStore = defineStore('locationConfig', {
  state: () => ({
    locationConfig: {},
  }),
  getters: {
    reportHierarchy: (state) => state.locationConfig.reportHierarchy,
    allowedRequestLeafNode: (state) => state.locationConfig.allowedRequestLeafNode,
    allowedProblemLeafNode: (state) => state.locationConfig.allowedProblemLeafNode,
    allowedChangeLeafNode: (state) => state.locationConfig.allowedChangeLeafNode,
    allowedReleaseLeafNode: (state) => state.locationConfig.allowedReleaseLeafNode,
  },
  actions: {
    async init() {
      if (isLoggedIn()) {
        await this.fetchConfig()
      }
    },
    async fetchConfig() {
      const data = await getHierarchyConfigApi(Constants.LOCATION)
      this.locationConfig = Object.freeze(data)
    },
    destroy() {
      this.locationConfig = {}
    },
  },
})
