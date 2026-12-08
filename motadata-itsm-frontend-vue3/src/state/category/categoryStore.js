import { defineStore } from 'pinia'
import { getCategoriesApi } from './api'
import api from '@api'
import { isLoggedIn } from '@utils/auth'
import { useLicenseStore } from '@/state/license'
import { getHierarchyConfigApi } from '@components/layouts/hierarchy-config/hierarchy-api'
import Constants from '@constants'
import { portalPrefix, portalUrl, portalPublicOrAdminPrefix } from '@utils/portal-path'

const _lastLoggedInByModule = {}

export const useCategoryStore = defineStore('category', {
  state: () => ({
    // Store categories in an object, keyed by module name
    categories: {},
  }),
  getters: {
    // Getter to retrieve categories for a specific module
    getCategoriesByModule: (state) => (moduleName) => {
      return state.categories[moduleName] || []
    },
  },
  actions: {
    async init() {
      if (isLoggedIn()) {
        // In a real app, you might want to pre-fetch for common modules
        // or fetch them on-demand when a component needs them.
        // For now, we'll let components trigger fetches.
      }
    },
    async fetch(moduleName, opts = {}) {
      const categoryConfigStore = useCategoryConfigStore()
      if (!categoryConfigStore.categoryConfig.id) {
        categoryConfigStore.fetchConfig()
      }

      const { force, ...params } = opts
      const currentLoggedIn = isLoggedIn()
      const lastLoggedIn = _lastLoggedInByModule[moduleName]
      const loginChanged = lastLoggedIn !== undefined && lastLoggedIn !== currentLoggedIn
      if (this.categories[moduleName] && !force && !loginChanged) return this.categories[moduleName]

      const licenseStore = useLicenseStore()
      const availableModules = licenseStore.availableModules || []

      const assetChildModules = availableModules.includes(Constants.ASSET)
        ? [
            Constants.ASSET_HARDWARE,
            Constants.ASSET_SOFTWARE,
            Constants.ASSET_NON_IT,
            Constants.ASSET_CONSUMABLE,
          ]
        : []

      // Special handling for service_catalog - it might not be in available modules but should still be fetchable
      const specialModules = ['service_catalog']

      if ([...availableModules, ...assetChildModules, ...specialModules].includes(moduleName)) {
        // Special handling for service_catalog - try different API endpoint
        if (moduleName === 'service_catalog') {
          try {
            // Try the standard category endpoint first
            const data = await getCategoriesApi(moduleName, false, params)
            this.setCategory(moduleName, Object.freeze(data))
            return data
          } catch (error) {
            console.warn(
              '[CategoryStore] Standard category endpoint failed for service_catalog, trying alternative...',
              error
            )

            // Try alternative module names
            const alternativeModules = [
              'service-catalog',
              'servicecatalog',
              'service_catalog_category',
            ]

            for (const altModule of alternativeModules) {
              try {
                const data = await getCategoriesApi(altModule, false, params)
                this.setCategory(moduleName, Object.freeze(data))
                return data
              } catch (altError) {
                console.warn('[CategoryStore] Alternative module name failed:', altModule, altError)
              }
            }

            // Try direct API call for service catalog categories
            try {
              const data = await api.get(
                `${portalPublicOrAdminPrefix(false)}/service_catalog/category`,
                {
                  params: {
                    ...(params || {}),
                  },
                  loader: false,
                  notify: false,
                }
              )
              this.setCategory(moduleName, Object.freeze(data))
              return data
            } catch (directError) {
              console.warn('[CategoryStore] Direct API call failed:', directError)
            }

            // Try alternative endpoint for service catalog categories
            try {
              const data = await api.get(
                portalUrl('/service-catalog/category', '/cportal/category/service-catalog'),
                {
                  params: {
                    ...(params || {}),
                  },
                  loader: false,
                  notify: false,
                }
              )
              this.setCategory(moduleName, Object.freeze(data))
              return data
            } catch {
              // ignore
            }

            // Try fetching from service catalog API and extracting categories
            try {
              const response = await api.post(
                `${portalPrefix()}/service_catalog/search/byqual`,
                {
                  qualDetails: undefined,
                },
                {
                  params: {
                    offset: 0,
                    size: 1000,
                  },
                  notify: false,
                }
              )

              // Extract unique categories from service catalogs
              const categories = []
              const categoryMap = new Map()

              if (response.objectList) {
                response.objectList.forEach((service) => {
                  if (
                    service.categoryId &&
                    service.categoryName &&
                    !categoryMap.has(service.categoryId)
                  ) {
                    categoryMap.set(service.categoryId, {
                      id: service.categoryId,
                      name: service.categoryName,
                      text: service.categoryName,
                      key: service.categoryId,
                    })
                  }
                })
              }

              const uniqueCategories = Array.from(categoryMap.values())

              this.setCategory(moduleName, Object.freeze(uniqueCategories))
              return uniqueCategories
            } catch (extractError) {
              console.warn('[CategoryStore] Category extraction failed:', extractError)
            }

            // If all attempts fail, return empty array
            console.warn('[CategoryStore] All attempts to fetch service catalog categories failed')
            this.setCategory(moduleName, Object.freeze([]))
            return []
          }
        } else {
          const data = await getCategoriesApi(moduleName, false, params)

          // Use a "mutation" like action to modify state
          this.setCategory(moduleName, Object.freeze(data))
          return data
        }
      } else {
        console.warn('[CategoryStore] Module not available:', moduleName)
        return []
      }
    },
    setCategory(moduleName, data) {
      this.categories[moduleName] = data
      _lastLoggedInByModule[moduleName] = isLoggedIn()
    },
    destroy() {
      this.categories = {}
      Object.keys(_lastLoggedInByModule).forEach((k) => delete _lastLoggedInByModule[k])
    },
  },
})

export const useCategoryConfigStore = defineStore('categoryConfig', {
  state: () => ({
    categoryConfig: {},
  }),
  getters: {
    allowedRequestLeafNode: (state) => state.categoryConfig.allowedRequestLeafNode,
    allowedProblemLeafNode: (state) => state.categoryConfig.allowedProblemLeafNode,
    allowedChangeLeafNode: (state) => state.categoryConfig.allowedChangeLeafNode,
    allowedReleaseLeafNode: (state) => state.categoryConfig.allowedReleaseLeafNode,
    allowedAssetLeafNode: (state) => state.categoryConfig.allowedAssetLeafNode,
    reportHierarchy: (state) => state.categoryConfig.reportHierarchy,
    requestStartingNumber: (state) => state.categoryConfig.requestStartingNumber,
    requestNumberPadding: (state) => state.categoryConfig.requestNumberPadding,
    curruentRequestNumber: (state) => state.categoryConfig.curruentRequestNumber,
    requestDefaultCategoryPrefix: (state) => state.categoryConfig.requestDefaultCategoryPrefix,
    companyWisePrefix: (state) => state.categoryConfig.companyWisePrefix,
  },
  actions: {
    async init() {
      if (isLoggedIn()) {
        await this.fetchConfig()
      }
    },
    async fetchConfig() {
      const data = await getHierarchyConfigApi(Constants.CATEGORY)
      this.categoryConfig = Object.freeze(data)
    },
    destroy() {
      this.categoryConfig = {}
    },
  },
})
