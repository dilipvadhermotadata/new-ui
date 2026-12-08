import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getReleaseTypeApi: vi.fn().mockResolvedValue([]),
}))

import { useReleaseTypeStore } from '../releaseTypeStore.js'

describe('useReleaseTypeStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useReleaseTypeStore()
  })

  describe('initial state', () => {
    it('has empty releaseTypes array', () => {
      expect(store.releaseTypes).toEqual([])
    })

    it('has isReleaseTypeLoaded set to false', () => {
      expect(store.isReleaseTypeLoaded).toBe(false)
    })
  })

  describe('getters', () => {
    it('releaseTypeOptions returns empty array when no releaseTypes', () => {
      expect(store.releaseTypeOptions).toEqual([])
    })

    it('releaseTypeOptions returns releaseTypes directly', () => {
      const types = [
        { id: 1, name: 'Major', color: '#111', archived: false },
        { id: 2, name: 'Minor', color: '#222', archived: true },
      ]
      store.$patch({ releaseTypes: types })
      expect(store.releaseTypeOptions).toEqual(types)
    })

    it('isReleaseTypeLoadedOption returns false initially', () => {
      expect(store.isReleaseTypeLoadedOption).toBe(false)
    })

    it('isReleaseTypeLoadedOption returns true after patch', () => {
      store.$patch({ isReleaseTypeLoaded: true })
      expect(store.isReleaseTypeLoadedOption).toBe(true)
    })
  })

  describe('actions', () => {
    describe('fetch', () => {
      it('calls getReleaseTypeApi with archived: true', async () => {
        const { getReleaseTypeApi } = await import('../api.js')
        await store.fetch()
        expect(getReleaseTypeApi).toHaveBeenCalledWith(true)
      })

      it('updates releaseTypes with returned data', async () => {
        const { getReleaseTypeApi } = await import('../api.js')
        getReleaseTypeApi.mockResolvedValueOnce([
          { id: 1, name: 'Major' },
          { id: 2, name: 'Minor' },
        ])
        await store.fetch()
        expect(store.releaseTypes).toHaveLength(2)
      })

      it('sets isReleaseTypeLoaded to true', async () => {
        const { getReleaseTypeApi } = await import('../api.js')
        getReleaseTypeApi.mockResolvedValueOnce([])
        await store.fetch()
        expect(store.isReleaseTypeLoaded).toBe(true)
      })

      it('replaces previous releaseTypes with new data', async () => {
        const { getReleaseTypeApi } = await import('../api.js')
        store.$patch({ releaseTypes: [{ id: 1 }, { id: 2 }] })
        getReleaseTypeApi.mockResolvedValueOnce([{ id: 99 }])
        await store.fetch()
        expect(store.releaseTypes).toHaveLength(1)
        expect(store.releaseTypes[0].id).toBe(99)
      })
    })

    describe('destroy', () => {
      it('clears releaseTypes state', () => {
        store.$patch({ releaseTypes: [{ id: 1 }, { id: 2 }] })
        store.destroy()
        expect(store.releaseTypes).toEqual([])
      })

      it('resets isReleaseTypeLoaded to false', () => {
        store.$patch({ isReleaseTypeLoaded: true })
        store.destroy()
        expect(store.isReleaseTypeLoaded).toBe(false)
      })

      it('can be called on already empty state without throwing', () => {
        expect(() => store.destroy()).not.toThrow()
        expect(store.releaseTypes).toEqual([])
      })
    })
  })
})
