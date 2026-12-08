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

import {
  useLocationComputed,
  useLocationMethods,
  useLocationConfigComputed,
  useLocationConfigMethods,
  useLocationStore,
  useLocationConfigStore,
} from '../helpers.js'

describe('Location helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useLocationComputed', () => {
    it('returns locations ref', () => {
      const computed = useLocationComputed()
      expect(computed).toHaveProperty('locations')
    })

    it('returns locationOptions ref', () => {
      const computed = useLocationComputed()
      expect(computed).toHaveProperty('locationOptions')
    })
  })

  describe('useLocationMethods', () => {
    it('returns fetchLocation method', () => {
      const methods = useLocationMethods()
      expect(methods).toHaveProperty('fetchLocation')
      expect(typeof methods.fetchLocation).toBe('function')
    })

    it('returns initLocation method', () => {
      const methods = useLocationMethods()
      expect(methods).toHaveProperty('initLocation')
      expect(typeof methods.initLocation).toBe('function')
    })

    it('returns destroyLocation method', () => {
      const methods = useLocationMethods()
      expect(methods).toHaveProperty('destroyLocation')
      expect(typeof methods.destroyLocation).toBe('function')
    })

    it('destroyLocation resets the store', () => {
      const store = useLocationStore()
      store.locations = [{ id: 1, name: 'NY' }]
      const methods = useLocationMethods()
      methods.destroyLocation()
      expect(store.locations).toEqual([])
    })
  })

  describe('useLocationConfigComputed', () => {
    it('returns locationConfig ref', () => {
      const computed = useLocationConfigComputed()
      expect(computed).toHaveProperty('locationConfig')
    })

    it('returns reportHierarchy ref', () => {
      const computed = useLocationConfigComputed()
      expect(computed).toHaveProperty('reportHierarchy')
    })

    it('returns requestOnlyLeafNodeSelectable ref (aliased from allowedRequestLeafNode)', () => {
      const computed = useLocationConfigComputed()
      expect(computed).toHaveProperty('requestOnlyLeafNodeSelectable')
    })

    it('returns problemOnlyLeafNodeSelectable ref', () => {
      const computed = useLocationConfigComputed()
      expect(computed).toHaveProperty('problemOnlyLeafNodeSelectable')
    })

    it('returns changeOnlyLeafNodeSelectable ref', () => {
      const computed = useLocationConfigComputed()
      expect(computed).toHaveProperty('changeOnlyLeafNodeSelectable')
    })

    it('returns releaseOnlyLeafNodeSelectable ref', () => {
      const computed = useLocationConfigComputed()
      expect(computed).toHaveProperty('releaseOnlyLeafNodeSelectable')
    })
  })

  describe('useLocationConfigMethods', () => {
    it('returns locationConfigFetch method', () => {
      const methods = useLocationConfigMethods()
      expect(methods).toHaveProperty('locationConfigFetch')
      expect(typeof methods.locationConfigFetch).toBe('function')
    })

    it('returns initLocationConfig method', () => {
      const methods = useLocationConfigMethods()
      expect(methods).toHaveProperty('initLocationConfig')
      expect(typeof methods.initLocationConfig).toBe('function')
    })

    it('returns destroyLocationConfig method', () => {
      const methods = useLocationConfigMethods()
      expect(methods).toHaveProperty('destroyLocationConfig')
      expect(typeof methods.destroyLocationConfig).toBe('function')
    })

    it('destroyLocationConfig resets the config store', () => {
      const store = useLocationConfigStore()
      store.locationConfig = { reportHierarchy: true }
      const methods = useLocationConfigMethods()
      methods.destroyLocationConfig()
      expect(store.locationConfig).toEqual({})
    })
  })

  describe('store re-exports', () => {
    it('exports useLocationStore', () => {
      expect(useLocationStore).toBeDefined()
      expect(typeof useLocationStore).toBe('function')
    })

    it('exports useLocationConfigStore', () => {
      expect(useLocationConfigStore).toBeDefined()
      expect(typeof useLocationConfigStore).toBe('function')
    })
  })
})
