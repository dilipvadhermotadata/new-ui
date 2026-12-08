import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@state/license', () => ({
  useLicenseStore: vi.fn(() => ({
    availableModules: ['request', 'problem', 'change'],
  })),
}))

vi.mock('@components/layouts/hierarchy-config/hierarchy-api', () => ({
  getHierarchyConfigApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('../api.js', () => ({
  getCategoriesApi: vi.fn().mockResolvedValue([]),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

import { getHierarchyConfigApi } from '@components/layouts/hierarchy-config/hierarchy-api'

describe('category/helpers.js', () => {
  let useCategoryStore
  let useCategoryConfigStore
  let useCategoryComputed
  let useCategoryMethods
  let useCategoryConfigComputed
  let useCategoryConfigMethods

  beforeEach(async () => {
    vi.clearAllMocks()
    getHierarchyConfigApi.mockResolvedValue({})

    const pinia = createPinia()
    setActivePinia(pinia)

    const storeMod = await import('../categoryStore.js')
    useCategoryStore = storeMod.useCategoryStore
    useCategoryConfigStore = storeMod.useCategoryConfigStore

    const helpersMod = await import('../helpers.js')
    useCategoryComputed = helpersMod.useCategoryComputed
    useCategoryMethods = helpersMod.useCategoryMethods
    useCategoryConfigComputed = helpersMod.useCategoryConfigComputed
    useCategoryConfigMethods = helpersMod.useCategoryConfigMethods
  })

  describe('useCategoryComputed', () => {
    it('returns categories and getCategoriesByModule refs', () => {
      const computed = useCategoryComputed()
      expect(computed).toHaveProperty('categories')
      expect(computed).toHaveProperty('getCategoriesByModule')
    })

    it('categories.value reflects store state', () => {
      const store = useCategoryStore()
      const mockCategories = { request: [{ id: 1, name: 'Hardware' }] }
      store.categories['request'] = mockCategories.request

      const computed = useCategoryComputed()
      expect(computed.categories.value['request']).toEqual(mockCategories.request)
    })

    it('getCategoriesByModule.value is a function that returns categories', () => {
      const store = useCategoryStore()
      store.categories['problem'] = [{ id: 2, name: 'Network' }]

      const computed = useCategoryComputed()
      // getCategoriesByModule from storeToRefs is a ref whose value is the getter function
      const getCategoriesFn = computed.getCategoriesByModule.value
      expect(typeof getCategoriesFn).toBe('function')
      const result = getCategoriesFn('problem')
      expect(result).toEqual([{ id: 2, name: 'Network' }])
    })

    it('getCategoriesByModule returns empty array for missing module', () => {
      const computed = useCategoryComputed()
      const getCategoriesFn = computed.getCategoriesByModule.value
      expect(getCategoriesFn('nonexistent')).toEqual([])
    })
  })

  describe('useCategoryMethods', () => {
    it('returns fetchCategories, destroyCategories, and setCategory functions', () => {
      const methods = useCategoryMethods()
      expect(typeof methods.fetchCategories).toBe('function')
      expect(typeof methods.destroyCategories).toBe('function')
      expect(typeof methods.setCategory).toBe('function')
    })

    it('setCategory sets categories in store', () => {
      const store = useCategoryStore()
      const methods = useCategoryMethods()

      const categories = [{ id: 1, name: 'Test Category' }]
      methods.setCategory('request', categories)

      expect(store.categories['request']).toEqual(categories)
    })

    it('destroyCategories clears the store', () => {
      const store = useCategoryStore()
      store.categories['request'] = [{ id: 1, name: 'Hardware' }]

      const methods = useCategoryMethods()
      methods.destroyCategories()

      expect(store.categories).toEqual({})
    })

    it('fetchCategories delegates to store.fetch', async () => {
      const getCategoriesApi = (await import('../api.js')).getCategoriesApi
      getCategoriesApi.mockResolvedValueOnce([{ id: 1, name: 'Hardware' }])

      const methods = useCategoryMethods()
      const result = await methods.fetchCategories('request')
      expect(result).toEqual([{ id: 1, name: 'Hardware' }])
    })
  })

  describe('useCategoryConfigComputed', () => {
    it('returns all expected config properties', () => {
      const computed = useCategoryConfigComputed()

      expect(computed).toHaveProperty('categoryConfig')
      expect(computed).toHaveProperty('allowedRequestLeafNode')
      expect(computed).toHaveProperty('allowedProblemLeafNode')
      expect(computed).toHaveProperty('allowedChangeLeafNode')
      expect(computed).toHaveProperty('allowedReleaseLeafNode')
      expect(computed).toHaveProperty('allowedAssetLeafNode')
      expect(computed).toHaveProperty('reportHierarchy')
      expect(computed).toHaveProperty('requestStartingNumber')
      expect(computed).toHaveProperty('requestNumberPadding')
      expect(computed).toHaveProperty('curruentRequestNumber')
      expect(computed).toHaveProperty('requestDefaultCategoryPrefix')
      expect(computed).toHaveProperty('companyWisePrefix')
    })

    it('categoryConfig.value reflects store state', async () => {
      const store = useCategoryConfigStore()
      getHierarchyConfigApi.mockResolvedValueOnce({ allowedRequestLeafNode: true, requestStartingNumber: 500 })
      await store.fetchConfig()

      const computed = useCategoryConfigComputed()
      expect(computed.categoryConfig.value).toMatchObject({
        allowedRequestLeafNode: true,
        requestStartingNumber: 500,
      })
    })

    it('allowedRequestLeafNode.value reflects store getter', async () => {
      const store = useCategoryConfigStore()
      getHierarchyConfigApi.mockResolvedValueOnce({ allowedRequestLeafNode: true })
      await store.fetchConfig()

      const computed = useCategoryConfigComputed()
      expect(computed.allowedRequestLeafNode.value).toBe(true)
    })

    it('requestStartingNumber.value reflects store getter', async () => {
      const store = useCategoryConfigStore()
      getHierarchyConfigApi.mockResolvedValueOnce({ requestStartingNumber: 1001 })
      await store.fetchConfig()

      const computed = useCategoryConfigComputed()
      expect(computed.requestStartingNumber.value).toBe(1001)
    })

    it('returns undefined values when config is empty', () => {
      const computed = useCategoryConfigComputed()
      expect(computed.allowedRequestLeafNode.value).toBeUndefined()
      expect(computed.companyWisePrefix.value).toBeUndefined()
    })
  })

  describe('useCategoryConfigMethods', () => {
    it('returns fetchCategoryConfig and destroyCategoryConfig functions', () => {
      const methods = useCategoryConfigMethods()
      expect(typeof methods.fetchCategoryConfig).toBe('function')
      expect(typeof methods.destroyCategoryConfig).toBe('function')
    })

    it('fetchCategoryConfig calls store.fetchConfig', async () => {
      getHierarchyConfigApi.mockResolvedValueOnce({ allowedRequestLeafNode: false })

      const methods = useCategoryConfigMethods()
      await methods.fetchCategoryConfig()

      expect(getHierarchyConfigApi).toHaveBeenCalledWith('category')
    })

    it('destroyCategoryConfig clears config in store', async () => {
      const store = useCategoryConfigStore()
      getHierarchyConfigApi.mockResolvedValueOnce({ allowedRequestLeafNode: true })
      await store.fetchConfig()

      const methods = useCategoryConfigMethods()
      methods.destroyCategoryConfig()

      expect(store.categoryConfig).toEqual({})
    })
  })

  describe('re-exports', () => {
    it('re-exports useCategoryStore', async () => {
      const helpersMod = await import('../helpers.js')
      expect(helpersMod.useCategoryStore).toBeDefined()
    })

    it('re-exports useCategoryConfigStore', async () => {
      const helpersMod = await import('../helpers.js')
      expect(helpersMod.useCategoryConfigStore).toBeDefined()
    })
  })
})
