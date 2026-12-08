import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getReasonTypeApi: vi.fn().mockResolvedValue([]),
}))

import { useReasonTypeStore } from '../reasonTypeStore.js'

describe('useReasonTypeStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useReasonTypeStore()
  })

  describe('initial state', () => {
    it('has empty reasonTypes array', () => {
      expect(store.reasonTypes).toEqual([])
    })

    it('has isReasonTypeLoaded set to false', () => {
      expect(store.isReasonTypeLoaded).toBe(false)
    })
  })

  describe('getters', () => {
    it('reasonTypeOptions returns empty array when no reasonTypes', () => {
      expect(store.reasonTypeOptions).toEqual([])
    })

    it('reasonTypeOptions returns reasonTypes directly', () => {
      const types = [
        { id: 1, name: 'User Error', color: '#aaa', archived: false },
        { id: 2, name: 'Software Bug', color: '#bbb', archived: false },
      ]
      store.$patch({ reasonTypes: types })
      expect(store.reasonTypeOptions).toEqual(types)
    })

    it('isReasonTypeLoadedOption returns false initially', () => {
      expect(store.isReasonTypeLoadedOption).toBe(false)
    })

    it('isReasonTypeLoadedOption returns true after patch', () => {
      store.$patch({ isReasonTypeLoaded: true })
      expect(store.isReasonTypeLoadedOption).toBe(true)
    })
  })

  describe('actions', () => {
    describe('fetch', () => {
      it('calls getReasonTypeApi with archived: true', async () => {
        const { getReasonTypeApi } = await import('../api.js')
        await store.fetch()
        expect(getReasonTypeApi).toHaveBeenCalledWith(true)
      })

      it('updates reasonTypes with returned data', async () => {
        const { getReasonTypeApi } = await import('../api.js')
        getReasonTypeApi.mockResolvedValueOnce([
          { id: 1, name: 'User Error' },
          { id: 2, name: 'Software Bug' },
        ])
        await store.fetch()
        expect(store.reasonTypes).toHaveLength(2)
      })

      it('sets isReasonTypeLoaded to true', async () => {
        const { getReasonTypeApi } = await import('../api.js')
        getReasonTypeApi.mockResolvedValueOnce([])
        await store.fetch()
        expect(store.isReasonTypeLoaded).toBe(true)
      })

      it('replaces previous reasonTypes with new data', async () => {
        const { getReasonTypeApi } = await import('../api.js')
        store.$patch({ reasonTypes: [{ id: 1 }, { id: 2 }] })
        getReasonTypeApi.mockResolvedValueOnce([{ id: 99 }])
        await store.fetch()
        expect(store.reasonTypes).toHaveLength(1)
        expect(store.reasonTypes[0].id).toBe(99)
      })
    })

    describe('destroy', () => {
      it('clears reasonTypes state', () => {
        store.$patch({ reasonTypes: [{ id: 1 }, { id: 2 }] })
        store.destroy()
        expect(store.reasonTypes).toEqual([])
      })

      it('resets isReasonTypeLoaded to false', () => {
        store.$patch({ isReasonTypeLoaded: true })
        store.destroy()
        expect(store.isReasonTypeLoaded).toBe(false)
      })

      it('can be called on already empty state without throwing', () => {
        expect(() => store.destroy()).not.toThrow()
        expect(store.reasonTypes).toEqual([])
      })
    })
  })
})
