import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('../api.js', () => ({
  fetchSourceApi: vi.fn().mockResolvedValue([]),
  getSourceApi: vi.fn().mockResolvedValue([]),
}))

import { useSourceStore } from '../sourceStore.js'

describe('useSourceStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useSourceStore()
  })

  describe('initial state', () => {
    it('has empty sources array', () => {
      expect(store.sources).toEqual([])
    })
  })

  describe('getters', () => {
    it('sourceOptions returns empty array when no sources', () => {
      expect(store.sourceOptions).toEqual([])
    })

    it('sourceOptions maps sources to full option shape', () => {
      store.$patch({
        sources: [
          { id: 1, name: 'Email', systemName: 'email', archived: false },
        ],
      })
      const opts = store.sourceOptions
      expect(opts).toHaveLength(1)
      expect(opts[0]).toMatchObject({
        key: 1,
        id: 1,
        value: 1,
        text: 'Email',
        label: 'Email',
        systemName: 'email',
        archived: false,
      })
    })

    it('sourceOptions maps multiple sources preserving order', () => {
      store.$patch({
        sources: [
          { id: 1, name: 'Email', systemName: 'email', archived: false },
          { id: 2, name: 'Phone', systemName: 'phone', archived: true },
        ],
      })
      const opts = store.sourceOptions
      expect(opts).toHaveLength(2)
      expect(opts[0].key).toBe(1)
      expect(opts[1].key).toBe(2)
    })

    it('sourceOptions includes archived flag on each option', () => {
      store.$patch({
        sources: [
          { id: 1, name: 'Archived Source', systemName: 'old', archived: true },
        ],
      })
      const opts = store.sourceOptions
      expect(opts[0].archived).toBe(true)
    })
  })

  describe('actions', () => {
    describe('init', () => {
      it('fetches when logged in', async () => {
        const { fetchSourceApi } = await import('../api.js')
        fetchSourceApi.mockResolvedValueOnce([{ id: 1 }])
        await store.init()
        expect(fetchSourceApi).toHaveBeenCalled()
      })

      it('skips fetch when not logged in', async () => {
        const { isLoggedIn } = await import('@utils/auth')
        isLoggedIn.mockReturnValueOnce(false)
        const { fetchSourceApi } = await import('../api.js')
        await store.init()
        expect(fetchSourceApi).not.toHaveBeenCalled()
      })

      it('updates sources state after init', async () => {
        const { fetchSourceApi } = await import('../api.js')
        fetchSourceApi.mockResolvedValueOnce([{ id: 1, name: 'Email' }])
        await store.init()
        expect(store.sources).toHaveLength(1)
      })
    })

    describe('fetch', () => {
      it('calls fetchSourceApi with archived: true', async () => {
        const { fetchSourceApi } = await import('../api.js')
        await store.fetch()
        expect(fetchSourceApi).toHaveBeenCalledWith(
          expect.objectContaining({ archived: true })
        )
      })

      it('updates sources state with returned data', async () => {
        const { fetchSourceApi } = await import('../api.js')
        fetchSourceApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
        await store.fetch()
        expect(store.sources).toHaveLength(2)
      })

      it('returns the fetched data', async () => {
        const { fetchSourceApi } = await import('../api.js')
        const mockData = [{ id: 1 }, { id: 2 }]
        fetchSourceApi.mockResolvedValueOnce(mockData)
        const result = await store.fetch()
        expect(result).toEqual(mockData)
      })

      it('merges extra params with archived: true', async () => {
        const { fetchSourceApi } = await import('../api.js')
        fetchSourceApi.mockResolvedValueOnce([])
        await store.fetch({ filter: 'active' })
        expect(fetchSourceApi).toHaveBeenCalledWith(
          expect.objectContaining({ archived: true, filter: 'active' })
        )
      })

      it('stores data as frozen object', async () => {
        const { fetchSourceApi } = await import('../api.js')
        fetchSourceApi.mockResolvedValueOnce([{ id: 1 }])
        await store.fetch()
        expect(Object.isFrozen(store.sources)).toBe(true)
      })

      it('replaces previous sources with new data when force is true', async () => {
        const { fetchSourceApi } = await import('../api.js')
        store.$patch({ sources: [{ id: 1 }, { id: 2 }, { id: 3 }] })
        fetchSourceApi.mockResolvedValueOnce([{ id: 10 }])
        await store.fetch({ force: true })
        expect(store.sources).toHaveLength(1)
        expect(store.sources[0].id).toBe(10)
      })

      it('skips fetch when data already exists and force is not set', async () => {
        const { fetchSourceApi } = await import('../api.js')
        store.$patch({ sources: [{ id: 1 }, { id: 2 }] })
        await store.fetch()
        expect(fetchSourceApi).not.toHaveBeenCalled()
      })

      it('returns cached sources when skipping fetch', async () => {
        const cached = [{ id: 1 }, { id: 2 }]
        store.$patch({ sources: cached })
        const result = await store.fetch()
        expect(result).toEqual(cached)
      })

      it('does not throw when populating sources (regression: currentLoggedIn must be declared)', async () => {
        // Guards against the half-applied login-bypass that referenced an
        // undeclared `currentLoggedIn`, throwing a ReferenceError on every fetch.
        const { fetchSourceApi } = await import('../api.js')
        fetchSourceApi.mockResolvedValueOnce([{ id: 1 }])
        await expect(store.fetch()).resolves.toBeDefined()
        expect(store.sources).toHaveLength(1)
        store.destroy() // reset module-level login tracking for isolation
      })

      it('bypasses cache and re-fetches when login state changes', async () => {
        const { fetchSourceApi } = await import('../api.js')
        const { isLoggedIn } = await import('@utils/auth')

        // First fetch while logged in caches data and records the login state
        fetchSourceApi.mockResolvedValueOnce([{ id: 1 }])
        await store.fetch()
        expect(fetchSourceApi).toHaveBeenCalledTimes(1)

        // A same-login-state fetch is still served from cache
        await store.fetch()
        expect(fetchSourceApi).toHaveBeenCalledTimes(1)

        // Login state flips (login / portal change) -> cache must be bypassed
        isLoggedIn.mockReturnValueOnce(false)
        fetchSourceApi.mockResolvedValueOnce([{ id: 2 }])
        await store.fetch()
        expect(fetchSourceApi).toHaveBeenCalledTimes(2)
        expect(store.sources[0].id).toBe(2)

        store.destroy() // reset module-level login tracking for isolation
      })
    })

    describe('destroy', () => {
      it('clears sources state', () => {
        store.$patch({ sources: [{ id: 1 }, { id: 2 }] })
        store.destroy()
        expect(store.sources).toEqual([])
      })

      it('can be called on already empty state', () => {
        expect(() => store.destroy()).not.toThrow()
        expect(store.sources).toEqual([])
      })
    })
  })
})
