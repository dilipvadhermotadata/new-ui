import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getBusinessServiceApi: vi.fn().mockResolvedValue([]),
}))

import { useBusinessServiceStore } from '../businessServiceStore.js'
import { getBusinessServiceApi } from '../api.js'

describe('useBusinessServiceStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useBusinessServiceStore()
  })

  describe('initial state', () => {
    it('initializes with empty services array', () => {
      expect(store.services).toEqual([])
    })

    it('initializes fetching as false', () => {
      expect(store.fetching).toBe(false)
    })
  })

  describe('businessServiceOptions getter', () => {
    it('returns the services array', () => {
      store.services = [
        { key: 1, id: 1, text: 'Email Service' },
        { key: 2, id: 2, text: 'VPN Service' },
      ]
      expect(store.businessServiceOptions).toEqual([
        { key: 1, id: 1, text: 'Email Service' },
        { key: 2, id: 2, text: 'VPN Service' },
      ])
    })

    it('returns empty array when services is empty', () => {
      expect(store.businessServiceOptions).toEqual([])
    })
  })

  describe('isBusinessServiceLoaded getter', () => {
    it('returns false when services array is empty', () => {
      store.services = []
      expect(store.isBusinessServiceLoaded).toBe(false)
    })

    it('returns true when loaded flag is set', () => {
      store.loaded = true
      expect(store.isBusinessServiceLoaded).toBe(true)
    })
  })

  describe('fetch action', () => {
    it('calls getBusinessServiceApi with archived=true', async () => {
      await store.fetch()
      expect(getBusinessServiceApi).toHaveBeenCalledWith(true)
    })

    it('sets services from API response', async () => {
      getBusinessServiceApi.mockResolvedValueOnce([
        { key: 1, id: 1, text: 'Email Service' },
        { key: 2, id: 2, text: 'VPN Service' },
      ])
      await store.fetch()
      expect(store.services).toHaveLength(2)
    })

    it('sets fetching to false after successful fetch', async () => {
      await store.fetch()
      expect(store.fetching).toBe(false)
    })

    it('sets fetching to false after failed fetch', async () => {
      getBusinessServiceApi.mockRejectedValueOnce(new Error('Network error'))
      await expect(store.fetch()).rejects.toThrow('Network error')
      expect(store.fetching).toBe(false)
    })

    it('sets loaded to true after successful fetch', async () => {
      getBusinessServiceApi.mockResolvedValueOnce([{ key: 1 }])
      await store.fetch()
      expect(store.loaded).toBe(true)
    })
  })

  describe('destroy action', () => {
    it('resets services to empty array', async () => {
      getBusinessServiceApi.mockResolvedValueOnce([
        { key: 1, id: 1, text: 'Email Service' },
      ])
      await store.fetch()
      expect(store.services).toHaveLength(1)
      store.destroy()
      expect(store.services).toEqual([])
    })

    it('resets fetching to false', () => {
      store.fetching = true
      store.destroy()
      expect(store.fetching).toBe(false)
    })
  })

  describe('resetState action', () => {
    it('resets the store state (delegates to destroy)', async () => {
      getBusinessServiceApi.mockResolvedValueOnce([
        { key: 1, id: 1, text: 'Email Service' },
      ])
      await store.fetch()
      store.resetState()
      expect(store.services).toEqual([])
    })
  })
})
