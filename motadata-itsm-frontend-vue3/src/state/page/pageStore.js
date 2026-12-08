import { defineStore } from 'pinia'
import FindIndex from 'lodash/findIndex'
import Constants from '@constants'
import { isLoggedIn, isPortalLogin } from '@utils/auth'
import { useModulesStore } from '@/state/modulesStore'
import { usePreferenceStore } from '@/state/preference/preferenceStore'
import { getSavedSearchApi, saveSearchApi, updateSearchApi, removeSearchApi } from './api'
import { useLicenseStore } from '@/state/license/licenseStore'
const defaultState = {
  loading: true,
  searches: [],
  selectedSearch: {},
  searchCriterias: [],
  searchDirty: false,
  currentListIds: [],
  pageData: {},
  listFilters: {},
}

export const usePageStore = defineStore('page', {
  state: () => ({
    pages: {}, // { [moduleName]: pageState }
  }),
  getters: {
    // Getter for a specific property of a module's page state
    getPageProperty: (state) => (moduleName, property) => {
      const page = state.pages[moduleName]
      if (page) {
        return page[property]
      }

      // If state is missing and we need currentListIds, check sessionStorage
      if (property === 'currentListIds') {
        try {
          const stored = sessionStorage.getItem(`page_${moduleName}_listIds`)
          if (stored) {
            return JSON.parse(stored)
          }
        } catch (e) {
          // fail silently
        }
      }

      return defaultState[property]
    },
    // Getter for previous/next item IDs
    getNextItemId: (state) => (moduleName, itemId) => {
      let currentListIds = state.pages[moduleName]?.currentListIds

      // Fallback to sessionStorage if not in state
      if (!currentListIds || currentListIds.length === 0) {
        try {
          const stored = sessionStorage.getItem(`page_${moduleName}_listIds`)
          if (stored) {
            currentListIds = JSON.parse(stored)
          }
        } catch (e) {
          // fail silently
        }
      }

      currentListIds = currentListIds || []
      const currentIndex = currentListIds.map(String).indexOf(String(itemId))
      if (currentIndex < 0 || currentIndex + 1 >= currentListIds.length) {
        return undefined
      }
      return currentListIds[currentIndex + 1]
    },
    getPreviousItemId: (state) => (moduleName, itemId) => {
      let currentListIds = state.pages[moduleName]?.currentListIds

      // Fallback to sessionStorage if not in state
      if (!currentListIds || currentListIds.length === 0) {
        try {
          const stored = sessionStorage.getItem(`page_${moduleName}_listIds`)
          if (stored) {
            currentListIds = JSON.parse(stored)
          }
        } catch (e) {
          // fail silently
        }
      }

      currentListIds = currentListIds || []
      const currentIndex = currentListIds.map(String).indexOf(String(itemId))
      if (currentIndex <= 0) {
        return undefined
      }
      return currentListIds[currentIndex - 1]
    },
  },
  actions: {
    // Ensures a module has a state entry
    _ensureState(moduleName) {
      if (!this.pages[moduleName]) {
        let currentListIds = []
        try {
          const stored = sessionStorage.getItem(`page_${moduleName}_listIds`)
          if (stored) {
            currentListIds = JSON.parse(stored)
          }
        } catch (e) {
          // fail silently
        }
        this.pages[moduleName] = { ...defaultState, currentListIds }
      }
    },

    async fetch(moduleName, params) {
      const modulesStore = useModulesStore()
      const preferenceStore = usePreferenceStore()
      const licenseStore = useLicenseStore()

      // For now, allow all ticket types and common modules
      const availableModules = licenseStore.availableModules
      const myAllowedModules = preferenceStore.myAllowedModules

      // Logic to determine if module should be fetched (from original action)
      const assetChildModules = availableModules.includes(Constants.ASSET)
        ? [
            Constants.ASSET_HARDWARE,
            Constants.ASSET_SOFTWARE,
            Constants.ASSET_NON_IT,
            Constants.ASSET_CONSUMABLE,
            Constants.ASSET_MOVEMENT,
          ]
        : []
      const patchChildModules = availableModules.includes(Constants.PATCH)
        ? [Constants.PATCH_COMPUTERS, Constants.PATCH_REMOTE_DEPLOYMENT]
        : []
      const vulnChildModules = availableModules.includes(Constants.VULN)
        ? [Constants.CVE, Constants.VULN_ENDPOINT_SCOPE, Constants.VULN_PATCH_CVE_VIEW]
        : []
      const deploymentChildModules = availableModules.includes(Constants.DEPLOYMENT)
        ? [
            Constants.PACKAGES_COMPUTERS,
            Constants.PACKAGES_REMOTE_DEPLOYMENT,
            Constants.REGISTRY_REMOTE_DEPLOYMENT,
          ]
        : []
      const checkUserSurveyModulePermission = myAllowedModules.includes(
        'admin.user_survey_management'
      )
        ? [Constants.USER_SURVEY]
        : []

      const allowedToFetch = [
        ...availableModules,
        ...assetChildModules,
        ...patchChildModules,
        ...vulnChildModules,
        ...deploymentChildModules,
        ...checkUserSurveyModulePermission,
        Constants.TASK,
        Constants.REQUESTER,
        Constants.TECHNICIAN,
      ].includes(moduleName)

      if (!allowedToFetch || isPortalLogin()) {
        // Never leave a module stranded on the `loading: true` default. List pages with
        // `immediate: false` only ever fetch once FlotoSearchSelector observes loading
        // flip true -> false, so returning without touching state hangs them on the
        // skeleton forever.
        this._ensureState(moduleName)
        this.pages[moduleName].loading = false
        return
      }

      this._ensureState(moduleName)
      this.pages[moduleName].loading = true

      try {
        const data = await getSavedSearchApi(moduleName, undefined, undefined, params)

        // If no searches returned, create a default "All" search
        const searches =
          data && data.length > 0
            ? data
            : [
                {
                  id: 'default-all',
                  key: 'default-all',
                  name: 'All',
                  systemName: 'all',
                  qualifications: [],
                  canDelete: false,
                },
              ]

        const defaultSearchId = preferenceStore.defaultSearchId(moduleName)
        const searchItem = searches.find(({ id }) => id === defaultSearchId)

        this.pages[moduleName].searches = searches.map(Object.freeze)
        this.pages[moduleName].selectedSearch = Object.freeze(searchItem || searches[0] || {})
        this.pages[moduleName].searchCriterias =
          this.pages[moduleName].selectedSearch.qualifications || []
      } catch (error) {
        console.error(`Failed to fetch searches for ${moduleName}:`, error)
        // Set default empty state on error
        this.pages[moduleName].searches = []
        this.pages[moduleName].selectedSearch = {}
        this.pages[moduleName].searchCriterias = []
      } finally {
        this.pages[moduleName].loading = false
      }
    },

    // A refetch reseeds searchCriterias, which would wipe the search the user left on a list
    // that remounts on list -> detail -> back. Used by usePersistedSearch.
    fetchOnce(moduleName, params) {
      if (this.pages[moduleName]?.searches?.length) return
      return this.fetch(moduleName, params)
    },

    setSearches(moduleName, searches) {
      this._ensureState(moduleName)
      this.pages[moduleName].searches = (searches || []).map(Object.freeze)
    },

    selectSearch(moduleName, search) {
      this._ensureState(moduleName)
      this.pages[moduleName].selectedSearch = Object.freeze(search)
      this.pages[moduleName].searchCriterias = (search || {}).qualifications || []
      this.pages[moduleName].searchDirty = false
    },

    async addSearch(moduleName, search) {
      const data = await saveSearchApi(moduleName, search)
      this._ensureState(moduleName)
      this.pages[moduleName].searches.push(Object.freeze(data))
      this.selectSearch(moduleName, data)
    },

    async updateSearch(moduleName, search) {
      const data = await updateSearchApi(moduleName, search)
      this._ensureState(moduleName)
      const index = FindIndex(this.pages[moduleName].searches, { id: data.id })
      if (index !== -1) {
        this.pages[moduleName].searches.splice(index, 1, Object.freeze(data))
        if (this.pages[moduleName].selectedSearch?.id === data.id) {
          this.selectSearch(moduleName, data)
        }
      }
    },

    async removeSearch(moduleName, searchId) {
      await removeSearchApi(moduleName, searchId)
      this._ensureState(moduleName)
      this.pages[moduleName].searches = this.pages[moduleName].searches.filter(
        ({ id }) => id !== searchId
      )
      if (this.pages[moduleName].selectedSearch?.id === searchId) {
        const preferenceStore = usePreferenceStore()
        const defaultSearchId = preferenceStore.defaultSearchId(moduleName)
        const newSelected =
          this.pages[moduleName].searches.find(({ id }) => id === defaultSearchId) ||
          this.pages[moduleName].searches[0]
        this.selectSearch(moduleName, newSelected)
      }
    },

    updateSearchCriterias(moduleName, criterias) {
      this._ensureState(moduleName)
      this.pages[moduleName].searchCriterias = criterias
      this.pages[moduleName].searchDirty = true
    },

    setListIds(moduleName, ids) {
      this._ensureState(moduleName)
      this.pages[moduleName].currentListIds = ids
      try {
        sessionStorage.setItem(`page_${moduleName}_listIds`, JSON.stringify(ids))
      } catch (e) {
        // fail silently
      }
    },

    setPageData(moduleName, data) {
      this._ensureState(moduleName)
      this.pages[moduleName].pageData = data
    },

    setListFilters(moduleName, filters) {
      this._ensureState(moduleName)
      this.pages[moduleName].listFilters = { ...(filters || {}) }
    },

    setDirty(moduleName, isDirty) {
      this._ensureState(moduleName)
      this.pages[moduleName].searchDirty = isDirty
    },

    reset(moduleName) {
      this._ensureState(moduleName)
      const preferenceStore = usePreferenceStore()
      const defaultSearchId = preferenceStore.defaultSearchId(moduleName)
      const foundItem = this.pages[moduleName].searches.find(({ id }) => id === defaultSearchId)
      this.selectSearch(moduleName, foundItem || this.pages[moduleName].searches[0])
      this.setListIds(moduleName, [])
      this.pages[moduleName].pageData = {}
      this.pages[moduleName].listFilters = {}
    },

    destroy(moduleName) {
      if (this.pages[moduleName]) {
        delete this.pages[moduleName]
      }
    },

    destroyAll() {
      this.pages = {}
    },
  },
})
