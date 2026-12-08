import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('../api.js', () => ({
  getChangeTypeApi: vi.fn().mockResolvedValue([]),
}))

import { useChangeTypeStore } from '../changeTypeStore.js'

describe('useChangeTypeStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useChangeTypeStore()
  })

  describe('initial state', () => {
    it('has empty changeTypes array', () => {
      expect(store.changeTypes).toEqual([])
    })

    it('has isChangeTypeLoaded set to false', () => {
      expect(store.isChangeTypeLoaded).toBe(false)
    })
  })

  describe('getters', () => {
    it('changeTypeOptions returns empty array when no changeTypes', () => {
      expect(store.changeTypeOptions).toEqual([])
    })

    it('changeTypeOptions returns changeTypes directly', () => {
      const types = [
        { id: 1, name: 'Standard', color: '#111', archived: false },
        { id: 2, name: 'Emergency', color: '#222', archived: true },
      ]
      store.$patch({ changeTypes: types })
      expect(store.changeTypeOptions).toEqual(types)
    })

    it('changeTypeColorsMap returns empty object when no changeTypes', () => {
      expect(store.changeTypeColorsMap).toEqual({})
    })

    it('changeTypeColorsMap maps id to color', () => {
      store.$patch({
        changeTypes: [
          { id: 1, color: '#aabbcc' },
          { id: 2, color: '#112233' },
        ],
      })
      expect(store.changeTypeColorsMap).toEqual({
        1: '#aabbcc',
        2: '#112233',
      })
    })

    it('changeTypeColorsMap handles item with undefined color', () => {
      store.$patch({ changeTypes: [{ id: 5, color: undefined }] })
      expect(store.changeTypeColorsMap[5]).toBeUndefined()
    })
  })

  describe('actions', () => {
    describe('init', () => {
      it('calls fetch when logged in', async () => {
        const { getChangeTypeApi } = await import('../api.js')
        getChangeTypeApi.mockResolvedValueOnce([{ id: 1 }])
        await store.init()
        expect(getChangeTypeApi).toHaveBeenCalled()
      })

      it('skips fetch when not logged in', async () => {
        const { isLoggedIn } = await import('@utils/auth')
        isLoggedIn.mockReturnValueOnce(false)
        const { getChangeTypeApi } = await import('../api.js')
        await store.init()
        expect(getChangeTypeApi).not.toHaveBeenCalled()
      })

      it('updates changeTypes state after init', async () => {
        const { getChangeTypeApi } = await import('../api.js')
        getChangeTypeApi.mockResolvedValueOnce([{ id: 1, name: 'Standard' }])
        await store.init()
        expect(store.changeTypes).toHaveLength(1)
      })

      it('sets isChangeTypeLoaded to true after init', async () => {
        const { getChangeTypeApi } = await import('../api.js')
        getChangeTypeApi.mockResolvedValueOnce([])
        await store.init()
        expect(store.isChangeTypeLoaded).toBe(true)
      })
    })

    describe('fetch', () => {
      it('calls getChangeTypeApi with archived: true', async () => {
        const { getChangeTypeApi } = await import('../api.js')
        await store.fetch()
        expect(getChangeTypeApi).toHaveBeenCalledWith(true)
      })

      it('updates changeTypes with returned data', async () => {
        const { getChangeTypeApi } = await import('../api.js')
        getChangeTypeApi.mockResolvedValueOnce([
          { id: 1, name: 'Standard' },
          { id: 2, name: 'Emergency' },
        ])
        await store.fetch()
        expect(store.changeTypes).toHaveLength(2)
      })

      it('sets isChangeTypeLoaded to true', async () => {
        const { getChangeTypeApi } = await import('../api.js')
        getChangeTypeApi.mockResolvedValueOnce([])
        await store.fetch()
        expect(store.isChangeTypeLoaded).toBe(true)
      })

      it('replaces previous changeTypes with new data when force is true', async () => {
        const { getChangeTypeApi } = await import('../api.js')
        store.$patch({ changeTypes: [{ id: 1 }, { id: 2 }, { id: 3 }] })
        getChangeTypeApi.mockResolvedValueOnce([{ id: 10 }])
        await store.fetch({ force: true })
        expect(store.changeTypes).toHaveLength(1)
        expect(store.changeTypes[0].id).toBe(10)
      })

      it('skips fetch when data already exists and force is not set', async () => {
        const { getChangeTypeApi } = await import('../api.js')
        store.$patch({ changeTypes: [{ id: 1 }, { id: 2 }] })
        await store.fetch()
        expect(getChangeTypeApi).not.toHaveBeenCalled()
      })
    })

    describe('destroy', () => {
      it('clears changeTypes state', () => {
        store.$patch({ changeTypes: [{ id: 1 }, { id: 2 }] })
        store.destroy()
        expect(store.changeTypes).toEqual([])
      })

      it('resets isChangeTypeLoaded to false', () => {
        store.$patch({ isChangeTypeLoaded: true })
        store.destroy()
        expect(store.isChangeTypeLoaded).toBe(false)
      })

      it('can be called on already empty state without throwing', () => {
        expect(() => store.destroy()).not.toThrow()
        expect(store.changeTypes).toEqual([])
      })
    })
  })
})
