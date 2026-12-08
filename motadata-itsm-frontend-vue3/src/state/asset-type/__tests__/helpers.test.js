import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('../api.js', () => ({
  getAssetsApi: vi.fn().mockResolvedValue([]),
}))

vi.mock('../license', () => ({
  useLicenseStore: vi.fn(() => ({
    availableModules: ['asset'],
  })),
}))

vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
  },
}))

import {
  useAssetTypeComputed,
  useAssetTypeMethods,
  useAssetTypeStore,
} from '../helpers.js'

describe('Asset Type helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useAssetTypeComputed', () => {
    it('returns assetTypes ref', () => {
      const computed = useAssetTypeComputed()
      expect(computed).toHaveProperty('assetTypes')
    })

    it('returns assetTypeOptions ref', () => {
      const computed = useAssetTypeComputed()
      expect(computed).toHaveProperty('assetTypeOptions')
    })

    it('assetTypes.value is empty array by default', () => {
      const computed = useAssetTypeComputed()
      expect(computed.assetTypes.value).toEqual([])
    })

    it('assetTypeOptions.value is empty array by default', () => {
      const computed = useAssetTypeComputed()
      expect(computed.assetTypeOptions.value).toEqual([])
    })
  })

  describe('useAssetTypeMethods', () => {
    it('returns initAssetTypes method', () => {
      const methods = useAssetTypeMethods()
      expect(methods).toHaveProperty('initAssetTypes')
      expect(typeof methods.initAssetTypes).toBe('function')
    })

    it('returns fetchAssetTypes method', () => {
      const methods = useAssetTypeMethods()
      expect(methods).toHaveProperty('fetchAssetTypes')
      expect(typeof methods.fetchAssetTypes).toBe('function')
    })

    it('returns destroyAssetTypes method', () => {
      const methods = useAssetTypeMethods()
      expect(methods).toHaveProperty('destroyAssetTypes')
      expect(typeof methods.destroyAssetTypes).toBe('function')
    })

    it('destroyAssetTypes resets the store', () => {
      const store = useAssetTypeStore()
      store.assetTypes = [{ id: 1, name: 'Hardware' }]
      const methods = useAssetTypeMethods()
      methods.destroyAssetTypes()
      expect(store.assetTypes).toEqual([])
    })
  })

  describe('useAssetTypeStore re-export', () => {
    it('exports useAssetTypeStore', () => {
      expect(useAssetTypeStore).toBeDefined()
      expect(typeof useAssetTypeStore).toBe('function')
    })
  })
})
