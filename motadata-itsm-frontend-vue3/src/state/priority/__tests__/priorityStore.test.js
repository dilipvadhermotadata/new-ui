import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('../api.js', () => ({
  fetchPrioritiesApi: vi.fn().mockResolvedValue([]),
  getPrioritiesApi: vi.fn().mockResolvedValue([]),
}))

import { usePriorityStore } from '../priorityStore.js'

describe('usePriorityStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = usePriorityStore()
  })

  describe('initial state', () => {
    it('has empty priorities array', () => {
      expect(store.priorities).toEqual([])
    })
  })

  describe('getters', () => {
    it('priorityOptions returns empty array when no priorities', () => {
      expect(store.priorityOptions).toEqual([])
    })

    it('priorityOptions maps priorities to option shape', () => {
      store.$patch({
        priorities: [
          { id: 1, name: 'High', color: '#ff0000', default: true, systemName: 'high' },
        ],
      })
      const opts = store.priorityOptions
      expect(opts).toHaveLength(1)
      expect(opts[0]).toMatchObject({
        id: 1,
        key: 1,
        text: 'High',
        color: '#ff0000',
        default: true,
        systemName: 'high',
      })
    })

    it('priorityOptions maps multiple priorities preserving order', () => {
      store.$patch({
        priorities: [
          { id: 1, name: 'Low', color: '#00ff00', default: false, systemName: 'low' },
          { id: 2, name: 'High', color: '#ff0000', default: true, systemName: 'high' },
        ],
      })
      const opts = store.priorityOptions
      expect(opts).toHaveLength(2)
      expect(opts[0].key).toBe(1)
      expect(opts[1].key).toBe(2)
    })
  })

  describe('actions', () => {
    describe('init', () => {
      it('fetches when logged in', async () => {
        const { fetchPrioritiesApi } = await import('../api.js')
        fetchPrioritiesApi.mockResolvedValueOnce([{ id: 1 }])
        await store.init()
        expect(fetchPrioritiesApi).toHaveBeenCalled()
      })

      it('skips fetch when not logged in', async () => {
        const { isLoggedIn } = await import('@utils/auth')
        isLoggedIn.mockReturnValueOnce(false)
        const { fetchPrioritiesApi } = await import('../api.js')
        await store.init()
        expect(fetchPrioritiesApi).not.toHaveBeenCalled()
      })

      it('updates priorities state after init', async () => {
        const { fetchPrioritiesApi } = await import('../api.js')
        fetchPrioritiesApi.mockResolvedValueOnce([{ id: 1, name: 'High' }])
        await store.init()
        expect(store.priorities).toHaveLength(1)
      })
    })

    describe('fetch', () => {
      it('calls fetchPrioritiesApi', async () => {
        const { fetchPrioritiesApi } = await import('../api.js')
        await store.fetch()
        expect(fetchPrioritiesApi).toHaveBeenCalled()
      })

      it('updates priorities state with returned data', async () => {
        const { fetchPrioritiesApi } = await import('../api.js')
        fetchPrioritiesApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
        await store.fetch()
        expect(store.priorities).toHaveLength(2)
      })

      it('passes params to fetchPrioritiesApi', async () => {
        const { fetchPrioritiesApi } = await import('../api.js')
        fetchPrioritiesApi.mockResolvedValueOnce([])
        await store.fetch({ filter: 'active' })
        expect(fetchPrioritiesApi).toHaveBeenCalledWith({ filter: 'active' })
      })

      it('replaces previous priorities with new data when force is true', async () => {
        const { fetchPrioritiesApi } = await import('../api.js')
        store.$patch({ priorities: [{ id: 1 }, { id: 2 }, { id: 3 }] })
        fetchPrioritiesApi.mockResolvedValueOnce([{ id: 10 }])
        await store.fetch({ force: true })
        expect(store.priorities).toHaveLength(1)
        expect(store.priorities[0].id).toBe(10)
      })

      it('skips fetch when data already exists and force is not set', async () => {
        const { fetchPrioritiesApi } = await import('../api.js')
        store.$patch({ priorities: [{ id: 1 }, { id: 2 }] })
        await store.fetch()
        expect(fetchPrioritiesApi).not.toHaveBeenCalled()
      })
    })

    describe('destroy', () => {
      it('clears priorities state', () => {
        store.$patch({ priorities: [{ id: 1 }, { id: 2 }] })
        store.destroy()
        expect(store.priorities).toEqual([])
      })

      it('can be called on already empty state', () => {
        expect(() => store.destroy()).not.toThrow()
        expect(store.priorities).toEqual([])
      })
    })
  })
})
