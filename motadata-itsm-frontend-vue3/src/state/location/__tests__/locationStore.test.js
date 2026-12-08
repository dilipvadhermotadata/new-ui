import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('../api.js', () => ({
  getLocationsApi: vi.fn().mockResolvedValue([]),
  searchLocationsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@components/layouts/hierarchy-config/hierarchy-api', () => ({
  getHierarchyConfigApi: vi.fn().mockResolvedValue({
    reportHierarchy: false,
    allowedRequestLeafNode: false,
    allowedProblemLeafNode: false,
    allowedChangeLeafNode: false,
    allowedReleaseLeafNode: false,
  }),
}))

vi.mock('@constants', () => ({
  default: {
    LOCATION: 'location',
  },
}))

import { useLocationStore, useLocationConfigStore } from '../locationStore.js'
import { getLocationsApi } from '../api.js'
import { getHierarchyConfigApi } from '@components/layouts/hierarchy-config/hierarchy-api'

describe('useLocationStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useLocationStore()
  })

  describe('initial state', () => {
    it('initializes with empty locations array', () => {
      expect(store.locations).toEqual([])
    })
  })

  describe('locationOptions getter', () => {
    it('returns the locations array', () => {
      store.locations = [{ id: 1, name: 'New York' }]
      expect(store.locationOptions).toEqual([{ id: 1, name: 'New York' }])
    })

    it('returns empty array when no locations loaded', () => {
      expect(store.locationOptions).toEqual([])
    })
  })

  describe('fetch action', () => {
    it('calls getLocationsApi with false (no archived)', async () => {
      await store.fetch()
      expect(getLocationsApi).toHaveBeenCalledWith(false, {})
    })

    it('stores fetched locations', async () => {
      getLocationsApi.mockResolvedValueOnce([
        { id: 1, name: 'New York' },
        { id: 2, name: 'London' },
      ])
      await store.fetch()
      expect(store.locations).toHaveLength(2)
    })

    it('returns the fetched data', async () => {
      const mockData = [{ id: 1, name: 'Paris' }]
      getLocationsApi.mockResolvedValueOnce(mockData)
      const result = await store.fetch()
      expect(result).toEqual(mockData)
    })

    it('accepts and passes params to the API', async () => {
      await store.fetch({ customParam: true })
      expect(getLocationsApi).toHaveBeenCalledWith(false, { customParam: true })
    })

    it('skips fetch when data already exists and force is not set', async () => {
      store.$patch({ locations: [{ id: 1, name: 'New York' }] })
      await store.fetch()
      expect(getLocationsApi).not.toHaveBeenCalled()
    })

    it('refetches when force is true even if data exists', async () => {
      store.$patch({ locations: [{ id: 1, name: 'New York' }] })
      getLocationsApi.mockResolvedValueOnce([{ id: 2, name: 'London' }])
      await store.fetch({ force: true })
      expect(getLocationsApi).toHaveBeenCalled()
      expect(store.locations).toHaveLength(1)
      expect(store.locations[0].name).toBe('London')
    })

    // Bug 43143: hierarchy config was only ever fetched by the admin drawer, so
    // the leaf-node flag read as undefined everywhere else.
    it('hydrates the hierarchy config', async () => {
      await store.fetch()
      expect(getHierarchyConfigApi).toHaveBeenCalledWith('location')
    })

    it('hydrates the hierarchy config even when locations are already cached', async () => {
      store.$patch({ locations: [{ id: 1, name: 'New York' }] })
      await store.fetch()
      expect(getLocationsApi).not.toHaveBeenCalled()
      expect(getHierarchyConfigApi).toHaveBeenCalledWith('location')
    })

    it('does not refetch the hierarchy config once loaded', async () => {
      const configStore = useLocationConfigStore()
      configStore.$patch({ locationConfig: { id: 5, allowedRequestLeafNode: true } })
      await store.fetch()
      expect(getHierarchyConfigApi).not.toHaveBeenCalled()
    })
  })

  describe('init action', () => {
    it('calls fetch when user is logged in', async () => {
      const fetchSpy = vi.spyOn(store, 'fetch')
      await store.init()
      expect(fetchSpy).toHaveBeenCalledTimes(1)
    })

    it('does not call fetch when user is not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      const fetchSpy = vi.spyOn(store, 'fetch')
      await store.init()
      expect(fetchSpy).not.toHaveBeenCalled()
    })
  })

  describe('destroy action', () => {
    it('resets locations to empty array', async () => {
      getLocationsApi.mockResolvedValueOnce([{ id: 1, name: 'Paris' }])
      await store.fetch()
      store.destroy()
      expect(store.locations).toEqual([])
    })
  })
})

describe('useLocationConfigStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useLocationConfigStore()
  })

  describe('initial state', () => {
    it('initializes with empty locationConfig', () => {
      expect(store.locationConfig).toEqual({})
    })
  })

  describe('getters', () => {
    beforeEach(() => {
      store.locationConfig = {
        reportHierarchy: true,
        allowedRequestLeafNode: true,
        allowedProblemLeafNode: false,
        allowedChangeLeafNode: true,
        allowedReleaseLeafNode: false,
      }
    })

    it('returns reportHierarchy from config', () => {
      expect(store.reportHierarchy).toBe(true)
    })

    it('returns allowedRequestLeafNode from config', () => {
      expect(store.allowedRequestLeafNode).toBe(true)
    })

    it('returns allowedProblemLeafNode from config', () => {
      expect(store.allowedProblemLeafNode).toBe(false)
    })

    it('returns allowedChangeLeafNode from config', () => {
      expect(store.allowedChangeLeafNode).toBe(true)
    })

    it('returns allowedReleaseLeafNode from config', () => {
      expect(store.allowedReleaseLeafNode).toBe(false)
    })
  })

  describe('fetchConfig action', () => {
    it('calls getHierarchyConfigApi with LOCATION constant', async () => {
      await store.fetchConfig()
      expect(getHierarchyConfigApi).toHaveBeenCalledWith('location')
    })

    it('stores the returned config', async () => {
      getHierarchyConfigApi.mockResolvedValueOnce({
        reportHierarchy: true,
        allowedRequestLeafNode: true,
      })
      await store.fetchConfig()
      expect(store.locationConfig.reportHierarchy).toBe(true)
    })
  })

  describe('init action', () => {
    it('calls fetchConfig when user is logged in', async () => {
      const fetchConfigSpy = vi.spyOn(store, 'fetchConfig')
      await store.init()
      expect(fetchConfigSpy).toHaveBeenCalledTimes(1)
    })

    it('does not call fetchConfig when user is not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      const fetchConfigSpy = vi.spyOn(store, 'fetchConfig')
      await store.init()
      expect(fetchConfigSpy).not.toHaveBeenCalled()
    })
  })

  describe('destroy action', () => {
    it('resets locationConfig to empty object', async () => {
      await store.fetchConfig()
      store.destroy()
      expect(store.locationConfig).toEqual({})
    })
  })
})
