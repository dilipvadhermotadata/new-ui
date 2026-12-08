import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getReleaseRiskTypeApi: vi.fn().mockResolvedValue([]),
}))

import { useReleaseRiskTypeStore } from '../releaseRiskTypeStore.js'

describe('useReleaseRiskTypeStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useReleaseRiskTypeStore()
  })

  describe('initial state', () => {
    it('has empty releaseReleaseRiskTypes array', () => {
      expect(store.releaseReleaseRiskTypes).toEqual([])
    })

    it('has isReleaseRiskTypeLoaded set to false', () => {
      expect(store.isReleaseRiskTypeLoaded).toBe(false)
    })
  })

  describe('getters', () => {
    it('releaseReleaseRiskTypeOptions returns empty array when no items', () => {
      expect(store.releaseReleaseRiskTypeOptions).toEqual([])
    })

    it('releaseReleaseRiskTypeOptions returns releaseReleaseRiskTypes directly', () => {
      const types = [
        { id: 1, name: 'Low Risk', color: '#0f0', archived: false },
        { id: 2, name: 'Critical', color: '#f00', archived: false },
      ]
      store.$patch({ releaseReleaseRiskTypes: types })
      expect(store.releaseReleaseRiskTypeOptions).toEqual(types)
    })

    it('isReleaseRiskTypeLoadedOption returns false initially', () => {
      expect(store.isReleaseRiskTypeLoadedOption).toBe(false)
    })

    it('isReleaseRiskTypeLoadedOption returns true after patch', () => {
      store.$patch({ isReleaseRiskTypeLoaded: true })
      expect(store.isReleaseRiskTypeLoadedOption).toBe(true)
    })
  })

  describe('actions', () => {
    describe('fetch', () => {
      it('calls getReleaseRiskTypeApi with archived: true', async () => {
        const { getReleaseRiskTypeApi } = await import('../api.js')
        await store.fetch()
        expect(getReleaseRiskTypeApi).toHaveBeenCalledWith(true)
      })

      it('updates releaseReleaseRiskTypes with returned data', async () => {
        const { getReleaseRiskTypeApi } = await import('../api.js')
        getReleaseRiskTypeApi.mockResolvedValueOnce([
          { id: 1, name: 'Low Risk' },
          { id: 2, name: 'Critical' },
        ])
        await store.fetch()
        expect(store.releaseReleaseRiskTypes).toHaveLength(2)
      })

      it('sets isReleaseRiskTypeLoaded to true', async () => {
        const { getReleaseRiskTypeApi } = await import('../api.js')
        getReleaseRiskTypeApi.mockResolvedValueOnce([])
        await store.fetch()
        expect(store.isReleaseRiskTypeLoaded).toBe(true)
      })

      it('replaces previous releaseReleaseRiskTypes with new data', async () => {
        const { getReleaseRiskTypeApi } = await import('../api.js')
        store.$patch({ releaseReleaseRiskTypes: [{ id: 1 }, { id: 2 }] })
        getReleaseRiskTypeApi.mockResolvedValueOnce([{ id: 99 }])
        await store.fetch()
        expect(store.releaseReleaseRiskTypes).toHaveLength(1)
        expect(store.releaseReleaseRiskTypes[0].id).toBe(99)
      })
    })

    describe('destroy', () => {
      it('clears releaseReleaseRiskTypes state', () => {
        store.$patch({ releaseReleaseRiskTypes: [{ id: 1 }, { id: 2 }] })
        store.destroy()
        expect(store.releaseReleaseRiskTypes).toEqual([])
      })

      it('resets isReleaseRiskTypeLoaded to false', () => {
        store.$patch({ isReleaseRiskTypeLoaded: true })
        store.destroy()
        expect(store.isReleaseRiskTypeLoaded).toBe(false)
      })

      it('can be called on already empty state without throwing', () => {
        expect(() => store.destroy()).not.toThrow()
        expect(store.releaseReleaseRiskTypes).toEqual([])
      })
    })
  })
})
