import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getReleaseReasonTypeApi: vi.fn().mockResolvedValue([]),
}))

import { useReleaseReasonTypeStore } from '../releaseReasonTypeStore.js'

describe('useReleaseReasonTypeStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useReleaseReasonTypeStore()
  })

  describe('initial state', () => {
    it('has empty releaseReasonTypes array', () => {
      expect(store.releaseReasonTypes).toEqual([])
    })

    it('has isReleaseReasonTypeLoaded set to false', () => {
      expect(store.isReleaseReasonTypeLoaded).toBe(false)
    })
  })

  describe('getters', () => {
    it('releaseReasonTypeOptions returns empty array when no releaseReasonTypes', () => {
      expect(store.releaseReasonTypeOptions).toEqual([])
    })

    it('releaseReasonTypeOptions returns releaseReasonTypes directly', () => {
      const types = [
        { id: 1, name: 'Bug Fix', color: '#111', archived: false },
        { id: 2, name: 'Feature', color: '#222', archived: false },
      ]
      store.$patch({ releaseReasonTypes: types })
      expect(store.releaseReasonTypeOptions).toEqual(types)
    })

    it('isReleaseReasonTypeLoadedOption returns false initially', () => {
      expect(store.isReleaseReasonTypeLoadedOption).toBe(false)
    })

    it('isReleaseReasonTypeLoadedOption returns true after patch', () => {
      store.$patch({ isReleaseReasonTypeLoaded: true })
      expect(store.isReleaseReasonTypeLoadedOption).toBe(true)
    })
  })

  describe('actions', () => {
    describe('fetch', () => {
      it('calls getReleaseReasonTypeApi with archived: true', async () => {
        const { getReleaseReasonTypeApi } = await import('../api.js')
        await store.fetch()
        expect(getReleaseReasonTypeApi).toHaveBeenCalledWith(true)
      })

      it('updates releaseReasonTypes with returned data', async () => {
        const { getReleaseReasonTypeApi } = await import('../api.js')
        getReleaseReasonTypeApi.mockResolvedValueOnce([
          { id: 1, name: 'Bug Fix' },
          { id: 2, name: 'Feature' },
        ])
        await store.fetch()
        expect(store.releaseReasonTypes).toHaveLength(2)
      })

      it('sets isReleaseReasonTypeLoaded to true', async () => {
        const { getReleaseReasonTypeApi } = await import('../api.js')
        getReleaseReasonTypeApi.mockResolvedValueOnce([])
        await store.fetch()
        expect(store.isReleaseReasonTypeLoaded).toBe(true)
      })

      it('replaces previous releaseReasonTypes with new data', async () => {
        const { getReleaseReasonTypeApi } = await import('../api.js')
        store.$patch({ releaseReasonTypes: [{ id: 1 }, { id: 2 }] })
        getReleaseReasonTypeApi.mockResolvedValueOnce([{ id: 99 }])
        await store.fetch()
        expect(store.releaseReasonTypes).toHaveLength(1)
        expect(store.releaseReasonTypes[0].id).toBe(99)
      })
    })

    describe('destroy', () => {
      it('clears releaseReasonTypes state', () => {
        store.$patch({ releaseReasonTypes: [{ id: 1 }, { id: 2 }] })
        store.destroy()
        expect(store.releaseReasonTypes).toEqual([])
      })

      it('resets isReleaseReasonTypeLoaded to false', () => {
        store.$patch({ isReleaseReasonTypeLoaded: true })
        store.destroy()
        expect(store.isReleaseReasonTypeLoaded).toBe(false)
      })

      it('can be called on already empty state without throwing', () => {
        expect(() => store.destroy()).not.toThrow()
        expect(store.releaseReasonTypes).toEqual([])
      })
    })
  })
})
