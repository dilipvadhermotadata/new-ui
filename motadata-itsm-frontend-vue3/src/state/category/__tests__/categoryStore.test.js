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

const mockGetCategoriesApi = vi.fn().mockResolvedValue([])
vi.mock('../api.js', () => ({
  getCategoriesApi: (...args) => mockGetCategoriesApi(...args),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

import { isLoggedIn } from '@utils/auth'
import { useLicenseStore } from '@state/license'
import { getHierarchyConfigApi } from '@components/layouts/hierarchy-config/hierarchy-api'

describe('useCategoryStore', () => {
  let useCategoryStore

  beforeEach(async () => {
    vi.clearAllMocks()
    isLoggedIn.mockReturnValue(true)
    mockGetCategoriesApi.mockResolvedValue([])
    useLicenseStore.mockReturnValue({
      availableModules: ['request', 'problem', 'change'],
    })

    const pinia = createPinia()
    setActivePinia(pinia)
    const mod = await import('../categoryStore.js')
    useCategoryStore = mod.useCategoryStore
  })

  // ── Initial State ──

  describe('initial state', () => {
    it('has empty categories object', () => {
      const store = useCategoryStore()
      expect(store.categories).toEqual({})
    })
  })

  // ── Getters ──

  describe('getCategoriesByModule', () => {
    it('returns empty array when no categories for module', () => {
      const store = useCategoryStore()
      expect(store.getCategoriesByModule('request')).toEqual([])
    })

    it('returns categories for a specific module', () => {
      const store = useCategoryStore()
      const mockCategories = [
        { id: 1, name: 'Hardware', key: 1 },
        { id: 2, name: 'Software', key: 2 },
      ]
      store.categories['request'] = mockCategories
      expect(store.getCategoriesByModule('request')).toEqual(mockCategories)
    })

    it('returns empty array for module that has no categories even after others are set', () => {
      const store = useCategoryStore()
      store.categories['request'] = [{ id: 1, name: 'Hardware' }]
      expect(store.getCategoriesByModule('problem')).toEqual([])
    })
  })

  // ── Actions ──

  describe('fetch', () => {
    it('calls getCategoriesApi for available module and stores result', async () => {
      const mockData = [{ id: 1, name: 'Network', text: 'Network', key: 1 }]
      mockGetCategoriesApi.mockResolvedValueOnce(mockData)

      const store = useCategoryStore()
      const result = await store.fetch('request')

      expect(mockGetCategoriesApi).toHaveBeenCalledWith('request', false, {})
      expect(result).toEqual(mockData)
      expect(store.categories['request']).toEqual(mockData)
    })

    it('returns empty array and logs warning for unavailable module', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['request'],
      })
      const store = useCategoryStore()
      const result = await store.fetch('nonexistent_module')

      expect(result).toEqual([])
      expect(mockGetCategoriesApi).not.toHaveBeenCalled()
    })

    it('fetches asset sub-modules when asset is available', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['asset'],
      })
      mockGetCategoriesApi.mockResolvedValue([])

      const store = useCategoryStore()
      await store.fetch('asset_hardware')

      expect(mockGetCategoriesApi).toHaveBeenCalledWith('asset_hardware', false, {})
    })

    it('always allows fetching service_catalog', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['request'],
      })
      mockGetCategoriesApi.mockResolvedValueOnce([{ id: 1, name: 'IT Services' }])

      const store = useCategoryStore()
      const result = await store.fetch('service_catalog')

      expect(mockGetCategoriesApi).toHaveBeenCalledWith('service_catalog', false, {})
      expect(result).toEqual([{ id: 1, name: 'IT Services' }])
    })

    it('passes params to the API call', async () => {
      mockGetCategoriesApi.mockResolvedValueOnce([])
      const store = useCategoryStore()
      await store.fetch('request', { filter: 'active' })
      expect(mockGetCategoriesApi).toHaveBeenCalledWith('request', false, { filter: 'active' })
    })

    it('freezes data when storing categories', async () => {
      const mockData = [{ id: 1, name: 'Hardware' }]
      mockGetCategoriesApi.mockResolvedValueOnce(mockData)

      const store = useCategoryStore()
      await store.fetch('request')

      // Object.freeze is applied — the stored data should be frozen
      expect(Object.isFrozen(store.categories['request'])).toBe(true)
    })
  })

  describe('fetch for service_catalog with fallback', () => {
    it('returns empty array when all service_catalog attempts fail', async () => {
      useLicenseStore.mockReturnValue({ availableModules: [] })

      // Setup a fake api module for the fallback calls
      // Mock @api to also fail
      const apiMod = await import('@api')
      apiMod.default.get.mockRejectedValue(new Error('Not found'))
      apiMod.default.post.mockRejectedValue(new Error('Not found'))
      mockGetCategoriesApi.mockRejectedValue(new Error('Not found'))

      const store = useCategoryStore()
      const result = await store.fetch('service_catalog')

      expect(result).toEqual([])
      expect(store.categories['service_catalog']).toEqual([])
    })
  })

  describe('setCategory', () => {
    it('directly sets categories for a module', () => {
      const store = useCategoryStore()
      const categories = [{ id: 1, name: 'Direct Set' }]
      store.setCategory('problem', categories)
      expect(store.categories['problem']).toEqual(categories)
    })

    it('overwrites existing categories for a module', () => {
      const store = useCategoryStore()
      store.categories['request'] = [{ id: 1, name: 'Old' }]
      store.setCategory('request', [{ id: 2, name: 'New' }])
      expect(store.categories['request']).toEqual([{ id: 2, name: 'New' }])
    })
  })

  describe('destroy', () => {
    it('clears all categories', () => {
      const store = useCategoryStore()
      store.categories['request'] = [{ id: 1, name: 'Hardware' }]
      store.categories['problem'] = [{ id: 2, name: 'Network' }]

      store.destroy()

      expect(store.categories).toEqual({})
    })
  })

  describe('init', () => {
    it('does nothing specific when logged in (init is a no-op placeholder)', async () => {
      const store = useCategoryStore()
      await store.init()
      // init() doesn't fetch anything - just verify it doesn't throw
      expect(mockGetCategoriesApi).not.toHaveBeenCalled()
    })

    it('does not throw when not logged in', async () => {
      isLoggedIn.mockReturnValue(false)
      const store = useCategoryStore()
      await expect(store.init()).resolves.not.toThrow()
    })
  })

  // ── Additional coverage ──

  describe('fetch with different module names', () => {
    it('fetches categories for request module', async () => {
      const mockData = [{ id: 1, name: 'Hardware' }]
      mockGetCategoriesApi.mockResolvedValueOnce(mockData)
      const store = useCategoryStore()
      const result = await store.fetch('request')
      expect(mockGetCategoriesApi).toHaveBeenCalledWith('request', false, {})
      expect(result).toEqual(mockData)
    })

    it('fetches categories for problem module', async () => {
      useLicenseStore.mockReturnValue({ availableModules: ['problem'] })
      const mockData = [{ id: 2, name: 'Network' }]
      mockGetCategoriesApi.mockResolvedValueOnce(mockData)
      const store = useCategoryStore()
      const result = await store.fetch('problem')
      expect(mockGetCategoriesApi).toHaveBeenCalledWith('problem', false, {})
      expect(result).toEqual(mockData)
    })

    it('fetches categories for change module', async () => {
      const mockData = [{ id: 3, name: 'Infrastructure' }]
      mockGetCategoriesApi.mockResolvedValueOnce(mockData)
      const store = useCategoryStore()
      const result = await store.fetch('change')
      expect(result).toEqual(mockData)
    })

    it('fetches categories for asset_hardware sub-module when asset is available', async () => {
      useLicenseStore.mockReturnValue({ availableModules: ['asset'] })
      const mockData = [{ id: 4, name: 'Laptop' }]
      mockGetCategoriesApi.mockResolvedValueOnce(mockData)
      const store = useCategoryStore()
      const result = await store.fetch('asset_hardware')
      expect(mockGetCategoriesApi).toHaveBeenCalledWith('asset_hardware', false, {})
      expect(result).toEqual(mockData)
    })

    it('fetches categories for asset_software sub-module when asset is available', async () => {
      useLicenseStore.mockReturnValue({ availableModules: ['asset'] })
      mockGetCategoriesApi.mockResolvedValueOnce([])
      const store = useCategoryStore()
      await store.fetch('asset_software')
      expect(mockGetCategoriesApi).toHaveBeenCalledWith('asset_software', false, {})
    })

    it('fetches categories for asset_non_it sub-module when asset is available', async () => {
      useLicenseStore.mockReturnValue({ availableModules: ['asset'] })
      mockGetCategoriesApi.mockResolvedValueOnce([])
      const store = useCategoryStore()
      await store.fetch('asset_non_it')
      expect(mockGetCategoriesApi).toHaveBeenCalledWith('asset_non_it', false, {})
    })

    it('fetches categories for asset_consumable sub-module when asset is available', async () => {
      useLicenseStore.mockReturnValue({ availableModules: ['asset'] })
      mockGetCategoriesApi.mockResolvedValueOnce([])
      const store = useCategoryStore()
      await store.fetch('asset_consumable')
      expect(mockGetCategoriesApi).toHaveBeenCalledWith('asset_consumable', false, {})
    })

    it('does not fetch asset sub-modules when asset is NOT available', async () => {
      useLicenseStore.mockReturnValue({ availableModules: ['request'] })
      const store = useCategoryStore()
      const result = await store.fetch('asset_hardware')
      expect(result).toEqual([])
      expect(mockGetCategoriesApi).not.toHaveBeenCalled()
    })
  })

  describe('fetch caching and force', () => {
    it('returns cached categories when data already exists and force is not set', async () => {
      const store = useCategoryStore()
      const cachedData = [{ id: 1, name: 'Cached' }]
      store.categories['request'] = cachedData
      const result = await store.fetch('request')
      expect(result).toEqual(cachedData)
      expect(mockGetCategoriesApi).not.toHaveBeenCalled()
    })

    it('re-fetches when force is true even if data already exists', async () => {
      const store = useCategoryStore()
      store.categories['request'] = [{ id: 1, name: 'Old' }]
      const newData = [{ id: 2, name: 'New' }]
      mockGetCategoriesApi.mockResolvedValueOnce(newData)
      const result = await store.fetch('request', { force: true })
      expect(mockGetCategoriesApi).toHaveBeenCalled()
      expect(result).toEqual(newData)
    })
  })

  describe('service catalog category extraction', () => {
    it('tries alternative module names when standard endpoint fails for service_catalog', async () => {
      useLicenseStore.mockReturnValue({ availableModules: [] })

      // First call fails (standard endpoint)
      mockGetCategoriesApi.mockRejectedValueOnce(new Error('Not found'))
      // Alternative module names also fail
      mockGetCategoriesApi.mockRejectedValueOnce(new Error('Not found'))
      mockGetCategoriesApi.mockRejectedValueOnce(new Error('Not found'))
      mockGetCategoriesApi.mockRejectedValueOnce(new Error('Not found'))

      const apiMod = await import('@api')
      apiMod.default.get.mockRejectedValue(new Error('Not found'))
      apiMod.default.post.mockRejectedValue(new Error('Not found'))

      const store = useCategoryStore()
      const result = await store.fetch('service_catalog')
      expect(result).toEqual([])
    })

    it('extracts categories from service catalog search results when other endpoints fail', async () => {
      useLicenseStore.mockReturnValue({ availableModules: [] })

      // All getCategoriesApi calls fail
      mockGetCategoriesApi.mockRejectedValue(new Error('Not found'))

      const apiMod = await import('@api')
      // Direct API get calls fail
      apiMod.default.get.mockRejectedValue(new Error('Not found'))
      // Search endpoint returns services with categories
      apiMod.default.post.mockResolvedValueOnce({
        objectList: [
          { categoryId: 10, categoryName: 'IT Services' },
          { categoryId: 20, categoryName: 'HR Services' },
          { categoryId: 10, categoryName: 'IT Services' }, // duplicate
        ],
      })

      const store = useCategoryStore()
      const result = await store.fetch('service_catalog')

      expect(result).toHaveLength(2)
      expect(result[0]).toMatchObject({ id: 10, name: 'IT Services' })
      expect(result[1]).toMatchObject({ id: 20, name: 'HR Services' })
    })

    it('deduplicates categories by categoryId during extraction', async () => {
      useLicenseStore.mockReturnValue({ availableModules: [] })
      mockGetCategoriesApi.mockRejectedValue(new Error('Not found'))

      const apiMod = await import('@api')
      apiMod.default.get.mockRejectedValue(new Error('Not found'))
      apiMod.default.post.mockResolvedValueOnce({
        objectList: [
          { categoryId: 1, categoryName: 'Cat A' },
          { categoryId: 1, categoryName: 'Cat A' },
          { categoryId: 1, categoryName: 'Cat A' },
          { categoryId: 2, categoryName: 'Cat B' },
        ],
      })

      const store = useCategoryStore()
      const result = await store.fetch('service_catalog')

      expect(result).toHaveLength(2)
    })

    it('skips services without categoryId during extraction', async () => {
      useLicenseStore.mockReturnValue({ availableModules: [] })
      mockGetCategoriesApi.mockRejectedValue(new Error('Not found'))

      const apiMod = await import('@api')
      apiMod.default.get.mockRejectedValue(new Error('Not found'))
      apiMod.default.post.mockResolvedValueOnce({
        objectList: [
          { categoryId: null, categoryName: 'No ID' },
          { categoryId: undefined, categoryName: 'Undef ID' },
          { categoryName: 'Missing ID' },
          { categoryId: 5, categoryName: 'Valid' },
        ],
      })

      const store = useCategoryStore()
      const result = await store.fetch('service_catalog')

      expect(result).toHaveLength(1)
      expect(result[0].id).toBe(5)
    })

    it('skips services without categoryName during extraction', async () => {
      useLicenseStore.mockReturnValue({ availableModules: [] })
      mockGetCategoriesApi.mockRejectedValue(new Error('Not found'))

      const apiMod = await import('@api')
      apiMod.default.get.mockRejectedValue(new Error('Not found'))
      apiMod.default.post.mockResolvedValueOnce({
        objectList: [
          { categoryId: 5, categoryName: null },
          { categoryId: 6, categoryName: 'Valid' },
        ],
      })

      const store = useCategoryStore()
      const result = await store.fetch('service_catalog')

      expect(result).toHaveLength(1)
      expect(result[0].id).toBe(6)
    })

    it('handles empty objectList during extraction', async () => {
      useLicenseStore.mockReturnValue({ availableModules: [] })
      mockGetCategoriesApi.mockRejectedValue(new Error('Not found'))

      const apiMod = await import('@api')
      apiMod.default.get.mockRejectedValue(new Error('Not found'))
      apiMod.default.post.mockResolvedValueOnce({ objectList: [] })

      const store = useCategoryStore()
      const result = await store.fetch('service_catalog')

      expect(result).toEqual([])
    })
  })

  describe('error handling during fetch', () => {
    it('propagates error when getCategoriesApi throws for a non-service_catalog module', async () => {
      mockGetCategoriesApi.mockRejectedValueOnce(new Error('Server error'))
      const store = useCategoryStore()
      await expect(store.fetch('request')).rejects.toThrow('Server error')
    })

    it('logs warning for unavailable module', async () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
      useLicenseStore.mockReturnValue({ availableModules: [] })
      const store = useCategoryStore()
      const result = await store.fetch('nonexistent_module')
      expect(result).toEqual([])
      expect(warnSpy).toHaveBeenCalledWith(
        '[CategoryStore] Module not available:',
        'nonexistent_module'
      )
      warnSpy.mockRestore()
    })
  })

  describe('getCategoriesByModule with unknown module', () => {
    it('returns empty array for a module that was never fetched', () => {
      const store = useCategoryStore()
      expect(store.getCategoriesByModule('totally_unknown')).toEqual([])
    })

    it('returns empty array for undefined module name', () => {
      const store = useCategoryStore()
      expect(store.getCategoriesByModule(undefined)).toEqual([])
    })

    it('returns empty array for null module name', () => {
      const store = useCategoryStore()
      expect(store.getCategoriesByModule(null)).toEqual([])
    })
  })

  describe('destroy clears all module data', () => {
    it('getCategoriesByModule returns empty after destroy', () => {
      const store = useCategoryStore()
      store.categories['request'] = [{ id: 1, name: 'Hardware' }]
      store.categories['problem'] = [{ id: 2, name: 'Network' }]

      store.destroy()

      expect(store.getCategoriesByModule('request')).toEqual([])
      expect(store.getCategoriesByModule('problem')).toEqual([])
    })
  })
})

describe('useCategoryConfigStore', () => {
  let useCategoryConfigStore

  beforeEach(async () => {
    vi.clearAllMocks()
    isLoggedIn.mockReturnValue(true)
    getHierarchyConfigApi.mockResolvedValue({})

    const pinia = createPinia()
    setActivePinia(pinia)
    const mod = await import('../categoryStore.js')
    useCategoryConfigStore = mod.useCategoryConfigStore
  })

  // ── Initial State ──

  describe('initial state', () => {
    it('has empty categoryConfig object', () => {
      const store = useCategoryConfigStore()
      expect(store.categoryConfig).toEqual({})
    })
  })

  // ── Getters ──

  describe('getters', () => {
    it('allowedRequestLeafNode reflects categoryConfig', () => {
      const store = useCategoryConfigStore()
      store.categoryConfig = { allowedRequestLeafNode: true }
      expect(store.allowedRequestLeafNode).toBe(true)
    })

    it('allowedProblemLeafNode reflects categoryConfig', () => {
      const store = useCategoryConfigStore()
      store.categoryConfig = { allowedProblemLeafNode: false }
      expect(store.allowedProblemLeafNode).toBe(false)
    })

    it('allowedChangeLeafNode reflects categoryConfig', () => {
      const store = useCategoryConfigStore()
      store.categoryConfig = { allowedChangeLeafNode: true }
      expect(store.allowedChangeLeafNode).toBe(true)
    })

    it('allowedReleaseLeafNode reflects categoryConfig', () => {
      const store = useCategoryConfigStore()
      store.categoryConfig = { allowedReleaseLeafNode: false }
      expect(store.allowedReleaseLeafNode).toBe(false)
    })

    it('allowedAssetLeafNode reflects categoryConfig', () => {
      const store = useCategoryConfigStore()
      store.categoryConfig = { allowedAssetLeafNode: true }
      expect(store.allowedAssetLeafNode).toBe(true)
    })

    it('reportHierarchy reflects categoryConfig', () => {
      const store = useCategoryConfigStore()
      store.categoryConfig = { reportHierarchy: 'flat' }
      expect(store.reportHierarchy).toBe('flat')
    })

    it('requestStartingNumber reflects categoryConfig', () => {
      const store = useCategoryConfigStore()
      store.categoryConfig = { requestStartingNumber: 1000 }
      expect(store.requestStartingNumber).toBe(1000)
    })

    it('requestNumberPadding reflects categoryConfig', () => {
      const store = useCategoryConfigStore()
      store.categoryConfig = { requestNumberPadding: 5 }
      expect(store.requestNumberPadding).toBe(5)
    })

    it('curruentRequestNumber reflects categoryConfig', () => {
      const store = useCategoryConfigStore()
      store.categoryConfig = { curruentRequestNumber: 42 }
      expect(store.curruentRequestNumber).toBe(42)
    })

    it('requestDefaultCategoryPrefix reflects categoryConfig', () => {
      const store = useCategoryConfigStore()
      store.categoryConfig = { requestDefaultCategoryPrefix: 'REQ-' }
      expect(store.requestDefaultCategoryPrefix).toBe('REQ-')
    })

    it('companyWisePrefix reflects categoryConfig', () => {
      const store = useCategoryConfigStore()
      store.categoryConfig = { companyWisePrefix: true }
      expect(store.companyWisePrefix).toBe(true)
    })

    it('returns undefined for unset config properties', () => {
      const store = useCategoryConfigStore()
      expect(store.allowedRequestLeafNode).toBeUndefined()
      expect(store.requestStartingNumber).toBeUndefined()
    })
  })

  // ── Actions ──

  describe('fetchConfig', () => {
    it('calls getHierarchyConfigApi with category constant and stores result', async () => {
      const mockConfig = {
        allowedRequestLeafNode: true,
        requestStartingNumber: 100,
        requestNumberPadding: 4,
      }
      getHierarchyConfigApi.mockResolvedValueOnce(mockConfig)

      const store = useCategoryConfigStore()
      await store.fetchConfig()

      expect(getHierarchyConfigApi).toHaveBeenCalledWith('category')
      expect(store.categoryConfig).toEqual(mockConfig)
    })

    it('freezes the config data', async () => {
      const mockConfig = { allowedRequestLeafNode: false }
      getHierarchyConfigApi.mockResolvedValueOnce(mockConfig)

      const store = useCategoryConfigStore()
      await store.fetchConfig()

      expect(Object.isFrozen(store.categoryConfig)).toBe(true)
    })
  })

  describe('init', () => {
    it('calls fetchConfig when logged in', async () => {
      const mockConfig = { allowedRequestLeafNode: true }
      getHierarchyConfigApi.mockResolvedValueOnce(mockConfig)

      const store = useCategoryConfigStore()
      await store.init()

      expect(getHierarchyConfigApi).toHaveBeenCalled()
    })

    it('does not call fetchConfig when not logged in', async () => {
      isLoggedIn.mockReturnValue(false)
      const store = useCategoryConfigStore()
      await store.init()
      expect(getHierarchyConfigApi).not.toHaveBeenCalled()
    })
  })

  describe('destroy', () => {
    it('clears categoryConfig', async () => {
      getHierarchyConfigApi.mockResolvedValueOnce({ allowedRequestLeafNode: true })

      const store = useCategoryConfigStore()
      await store.fetchConfig()
      expect(store.categoryConfig).not.toEqual({})

      store.destroy()
      expect(store.categoryConfig).toEqual({})
    })
  })
})
