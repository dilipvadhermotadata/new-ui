import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('../api.js', () => ({
  getAssetsApi: vi.fn().mockResolvedValue([]),
}))

vi.mock('../../license', () => ({
  useLicenseStore: vi.fn(() => ({
    availableModules: ['asset'],
  })),
}))

vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
  },
}))

import { useAssetTypeStore } from '../assetTypeStore.js'
import { getAssetsApi } from '../api.js'

describe('useAssetTypeStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useAssetTypeStore()
  })

  describe('initial state', () => {
    it('initializes with empty assetTypes array', () => {
      expect(store.assetTypes).toEqual([])
    })
  })

  describe('assetTypeOptions getter', () => {
    it('returns the assetTypes array', () => {
      store.assetTypes = [
        { id: 1, name: 'Hardware' },
        { id: 2, name: 'Software' },
      ]
      expect(store.assetTypeOptions).toEqual([
        { id: 1, name: 'Hardware' },
        { id: 2, name: 'Software' },
      ])
    })

    it('returns empty array when no asset types loaded', () => {
      expect(store.assetTypeOptions).toEqual([])
    })
  })

  describe('fetch action', () => {
    it('calls getAssetsApi when ASSET module is available', async () => {
      await store.fetch()
      expect(getAssetsApi).toHaveBeenCalledTimes(1)
    })

    it('does not call getAssetsApi when ASSET module is not available', async () => {
      const { useLicenseStore } = await import('../../license')
      useLicenseStore.mockReturnValueOnce({ availableModules: [] })
      await store.fetch()
      expect(getAssetsApi).not.toHaveBeenCalled()
    })

    it('stores fetched asset types', async () => {
      getAssetsApi.mockResolvedValueOnce([
        { id: 1, name: 'Hardware' },
        { id: 2, name: 'Software' },
      ])
      await store.fetch()
      expect(store.assetTypes).toHaveLength(2)
    })

    it('passes params to getAssetsApi', async () => {
      await store.fetch({ archived: true })
      expect(getAssetsApi).toHaveBeenCalledWith({ archived: true })
    })

    it('skips fetch when data already exists and force is not set', async () => {
      store.$patch({ assetTypes: [{ id: 1, name: 'Hardware' }] })
      await store.fetch()
      expect(getAssetsApi).not.toHaveBeenCalled()
    })

    it('refetches when force is true even if data exists', async () => {
      store.$patch({ assetTypes: [{ id: 1, name: 'Hardware' }] })
      getAssetsApi.mockResolvedValueOnce([{ id: 2, name: 'Software' }])
      await store.fetch({ force: true })
      expect(getAssetsApi).toHaveBeenCalled()
      expect(store.assetTypes).toHaveLength(1)
      expect(store.assetTypes[0].name).toBe('Software')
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
    it('resets assetTypes to empty array', async () => {
      getAssetsApi.mockResolvedValueOnce([{ id: 1, name: 'Hardware' }])
      await store.fetch()
      expect(store.assetTypes).toHaveLength(1)
      store.destroy()
      expect(store.assetTypes).toEqual([])
    })
  })
})
