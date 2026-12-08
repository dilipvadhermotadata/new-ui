import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('../api.js', () => ({
  fetchImpactsApi: vi.fn().mockResolvedValue([]),
  getImpactsApi: vi.fn().mockResolvedValue([]),
}))

import { useImpactStore } from '../impactStore.js'

describe('useImpactStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useImpactStore()
  })

  describe('initial state', () => {
    it('has empty impacts array', () => {
      expect(store.impacts).toEqual([])
    })
  })

  describe('getters', () => {
    it('impactOptions returns empty array when no impacts', () => {
      expect(store.impactOptions).toEqual([])
    })

    it('impactOptions maps impacts to option shape', () => {
      store.$patch({
        impacts: [
          { id: 1, name: 'High', color: '#ff0000', default: true },
        ],
      })
      const opts = store.impactOptions
      expect(opts).toHaveLength(1)
      expect(opts[0]).toMatchObject({
        key: 1,
        text: 'High',
        color: '#ff0000',
        default: true,
      })
    })

    it('impactOptions does not include id directly on option (only key)', () => {
      store.$patch({
        impacts: [{ id: 5, name: 'Low', color: '#0f0', default: false }],
      })
      const opts = store.impactOptions
      expect(opts[0]).not.toHaveProperty('id')
      expect(opts[0].key).toBe(5)
    })

    it('impactOptions maps multiple impacts preserving order', () => {
      store.$patch({
        impacts: [
          { id: 1, name: 'Low', color: '#green', default: false },
          { id: 2, name: 'High', color: '#red', default: true },
        ],
      })
      const opts = store.impactOptions
      expect(opts).toHaveLength(2)
      expect(opts[0].key).toBe(1)
      expect(opts[1].key).toBe(2)
    })
  })

  describe('actions', () => {
    describe('init', () => {
      it('fetches when logged in', async () => {
        const { fetchImpactsApi } = await import('../api.js')
        fetchImpactsApi.mockResolvedValueOnce([{ id: 1 }])
        await store.init()
        expect(fetchImpactsApi).toHaveBeenCalled()
      })

      it('skips fetch when not logged in', async () => {
        const { isLoggedIn } = await import('@utils/auth')
        isLoggedIn.mockReturnValueOnce(false)
        const { fetchImpactsApi } = await import('../api.js')
        await store.init()
        expect(fetchImpactsApi).not.toHaveBeenCalled()
      })

      it('updates impacts state after init', async () => {
        const { fetchImpactsApi } = await import('../api.js')
        fetchImpactsApi.mockResolvedValueOnce([{ id: 1, name: 'High' }])
        await store.init()
        expect(store.impacts).toHaveLength(1)
      })
    })

    describe('fetch', () => {
      it('calls fetchImpactsApi', async () => {
        const { fetchImpactsApi } = await import('../api.js')
        await store.fetch()
        expect(fetchImpactsApi).toHaveBeenCalled()
      })

      it('updates impacts state with returned data', async () => {
        const { fetchImpactsApi } = await import('../api.js')
        fetchImpactsApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
        await store.fetch()
        expect(store.impacts).toHaveLength(2)
      })

      it('returns the fetched data', async () => {
        const { fetchImpactsApi } = await import('../api.js')
        const mockData = [{ id: 1 }, { id: 2 }]
        fetchImpactsApi.mockResolvedValueOnce(mockData)
        const result = await store.fetch()
        expect(result).toEqual(mockData)
      })

      it('passes params to fetchImpactsApi', async () => {
        const { fetchImpactsApi } = await import('../api.js')
        fetchImpactsApi.mockResolvedValueOnce([])
        await store.fetch({ filter: 'active' })
        expect(fetchImpactsApi).toHaveBeenCalledWith({ filter: 'active' })
      })

      it('stores data as frozen object', async () => {
        const { fetchImpactsApi } = await import('../api.js')
        fetchImpactsApi.mockResolvedValueOnce([{ id: 1 }])
        await store.fetch()
        expect(Object.isFrozen(store.impacts)).toBe(true)
      })

      it('skips fetch when data already exists and force is not set', async () => {
        const { fetchImpactsApi } = await import('../api.js')
        store.$patch({ impacts: [{ id: 1 }, { id: 2 }] })
        await store.fetch()
        expect(fetchImpactsApi).not.toHaveBeenCalled()
      })

      it('replaces previous data when force is true', async () => {
        const { fetchImpactsApi } = await import('../api.js')
        store.$patch({ impacts: [{ id: 1 }, { id: 2 }] })
        fetchImpactsApi.mockResolvedValueOnce([{ id: 10 }])
        await store.fetch({ force: true })
        expect(store.impacts).toHaveLength(1)
        expect(store.impacts[0].id).toBe(10)
      })
    })

    describe('destroy', () => {
      it('clears impacts state', () => {
        store.$patch({ impacts: [{ id: 1 }, { id: 2 }] })
        store.destroy()
        expect(store.impacts).toEqual([])
      })

      it('can be called on already empty state', () => {
        expect(() => store.destroy()).not.toThrow()
        expect(store.impacts).toEqual([])
      })
    })
  })
})
