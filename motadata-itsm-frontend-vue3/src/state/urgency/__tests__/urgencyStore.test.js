import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('../api.js', () => ({
  getUrgenciesApi: vi.fn().mockResolvedValue([]),
}))

import { useUrgencyStore } from '../urgencyStore.js'

describe('useUrgencyStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useUrgencyStore()
  })

  describe('initial state', () => {
    it('has empty urgencies array', () => {
      expect(store.urgencies).toEqual([])
    })
  })

  describe('getters', () => {
    it('urgencyOptions returns empty array when no urgencies', () => {
      expect(store.urgencyOptions).toEqual([])
    })

    it('urgencyOptions maps urgencies to option shape', () => {
      store.$patch({
        urgencies: [
          { id: 1, name: 'Critical', color: '#ff0000', default: true },
        ],
      })
      const opts = store.urgencyOptions
      expect(opts).toHaveLength(1)
      expect(opts[0]).toMatchObject({
        key: 1,
        text: 'Critical',
        color: '#ff0000',
        default: true,
      })
    })

    it('urgencyOptions does not include id directly on option (only key)', () => {
      store.$patch({
        urgencies: [{ id: 5, name: 'Low', color: '#0f0', default: false }],
      })
      const opts = store.urgencyOptions
      expect(opts[0]).not.toHaveProperty('id')
      expect(opts[0].key).toBe(5)
    })

    it('urgencyOptions maps multiple urgencies preserving order', () => {
      store.$patch({
        urgencies: [
          { id: 1, name: 'Low', color: '#green', default: false },
          { id: 2, name: 'High', color: '#red', default: true },
        ],
      })
      const opts = store.urgencyOptions
      expect(opts).toHaveLength(2)
      expect(opts[0].key).toBe(1)
      expect(opts[1].key).toBe(2)
    })
  })

  describe('actions', () => {
    describe('init', () => {
      it('fetches when logged in', async () => {
        const { getUrgenciesApi } = await import('../api.js')
        getUrgenciesApi.mockResolvedValueOnce([{ id: 1 }])
        await store.init()
        expect(getUrgenciesApi).toHaveBeenCalled()
      })

      it('skips fetch when not logged in', async () => {
        const { isLoggedIn } = await import('@utils/auth')
        isLoggedIn.mockReturnValueOnce(false)
        const { getUrgenciesApi } = await import('../api.js')
        await store.init()
        expect(getUrgenciesApi).not.toHaveBeenCalled()
      })

      it('updates urgencies state after init', async () => {
        const { getUrgenciesApi } = await import('../api.js')
        getUrgenciesApi.mockResolvedValueOnce([{ id: 1, name: 'Critical' }])
        await store.init()
        expect(store.urgencies).toHaveLength(1)
      })
    })

    describe('fetch', () => {
      it('calls getUrgenciesApi', async () => {
        const { getUrgenciesApi } = await import('../api.js')
        await store.fetch()
        expect(getUrgenciesApi).toHaveBeenCalled()
      })

      it('updates urgencies state with returned data', async () => {
        const { getUrgenciesApi } = await import('../api.js')
        getUrgenciesApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
        await store.fetch()
        expect(store.urgencies).toHaveLength(2)
      })

      it('returns the fetched data', async () => {
        const { getUrgenciesApi } = await import('../api.js')
        const mockData = [{ id: 1 }, { id: 2 }]
        getUrgenciesApi.mockResolvedValueOnce(mockData)
        const result = await store.fetch()
        expect(result).toEqual(mockData)
      })

      it('passes params to getUrgenciesApi', async () => {
        const { getUrgenciesApi } = await import('../api.js')
        getUrgenciesApi.mockResolvedValueOnce([])
        await store.fetch({ filter: 'active' })
        expect(getUrgenciesApi).toHaveBeenCalledWith({ filter: 'active' })
      })

      it('replaces previous urgencies with new data when force is true', async () => {
        const { getUrgenciesApi } = await import('../api.js')
        store.$patch({ urgencies: [{ id: 1 }, { id: 2 }, { id: 3 }] })
        getUrgenciesApi.mockResolvedValueOnce([{ id: 10 }])
        await store.fetch({ force: true })
        expect(store.urgencies).toHaveLength(1)
        expect(store.urgencies[0].id).toBe(10)
      })

      it('skips fetch when data already exists and force is not set', async () => {
        const { getUrgenciesApi } = await import('../api.js')
        store.$patch({ urgencies: [{ id: 1 }, { id: 2 }] })
        await store.fetch()
        expect(getUrgenciesApi).not.toHaveBeenCalled()
      })
    })

    describe('destroy', () => {
      it('clears urgencies state', () => {
        store.$patch({ urgencies: [{ id: 1 }, { id: 2 }] })
        store.destroy()
        expect(store.urgencies).toEqual([])
      })

      it('can be called on already empty state', () => {
        expect(() => store.destroy()).not.toThrow()
        expect(store.urgencies).toEqual([])
      })
    })
  })
})
