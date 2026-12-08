import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getProjectTypeApi: vi.fn().mockResolvedValue([]),
}))

import { useProjectTypeStore } from '../projectTypeStore.js'

describe('useProjectTypeStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useProjectTypeStore()
  })

  describe('initial state', () => {
    it('has empty projectTypes array', () => {
      expect(store.projectTypes).toEqual([])
    })

    it('has isProjectTypeLoaded set to false', () => {
      expect(store.isProjectTypeLoaded).toBe(false)
    })
  })

  describe('getters', () => {
    it('projectTypeOptions returns empty array when no projectTypes', () => {
      expect(store.projectTypeOptions).toEqual([])
    })

    it('projectTypeOptions returns projectTypes directly', () => {
      const types = [
        { id: 1, name: 'Internal', color: '#111', archived: false },
        { id: 2, name: 'External', color: '#222', archived: false },
      ]
      store.$patch({ projectTypes: types })
      expect(store.projectTypeOptions).toEqual(types)
    })

    it('isProjectTypeLoadedOption returns false initially', () => {
      expect(store.isProjectTypeLoadedOption).toBe(false)
    })

    it('isProjectTypeLoadedOption returns true after patch', () => {
      store.$patch({ isProjectTypeLoaded: true })
      expect(store.isProjectTypeLoadedOption).toBe(true)
    })
  })

  describe('actions', () => {
    describe('init', () => {
      it('does not throw when called', async () => {
        await expect(store.init()).resolves.not.toThrow()
      })

      it('does not call getProjectTypeApi (init is a no-op)', async () => {
        const { getProjectTypeApi } = await import('../api.js')
        await store.init()
        expect(getProjectTypeApi).not.toHaveBeenCalled()
      })
    })

    describe('fetch', () => {
      it('calls getProjectTypeApi with archived: true', async () => {
        const { getProjectTypeApi } = await import('../api.js')
        await store.fetch()
        expect(getProjectTypeApi).toHaveBeenCalledWith(true)
      })

      it('updates projectTypes with returned data', async () => {
        const { getProjectTypeApi } = await import('../api.js')
        getProjectTypeApi.mockResolvedValueOnce([
          { id: 1, name: 'Internal' },
          { id: 2, name: 'External' },
        ])
        await store.fetch()
        expect(store.projectTypes).toHaveLength(2)
      })

      it('sets isProjectTypeLoaded to true', async () => {
        const { getProjectTypeApi } = await import('../api.js')
        getProjectTypeApi.mockResolvedValueOnce([])
        await store.fetch()
        expect(store.isProjectTypeLoaded).toBe(true)
      })

      it('replaces previous projectTypes with new data when force is true', async () => {
        const { getProjectTypeApi } = await import('../api.js')
        store.$patch({ projectTypes: [{ id: 1 }, { id: 2 }] })
        getProjectTypeApi.mockResolvedValueOnce([{ id: 99 }])
        await store.fetch({ force: true })
        expect(store.projectTypes).toHaveLength(1)
        expect(store.projectTypes[0].id).toBe(99)
      })

      it('skips fetch when data already exists and force is not set', async () => {
        const { getProjectTypeApi } = await import('../api.js')
        store.$patch({ projectTypes: [{ id: 1 }, { id: 2 }] })
        await store.fetch()
        expect(getProjectTypeApi).not.toHaveBeenCalled()
      })
    })

    describe('destroy', () => {
      it('clears projectTypes state', () => {
        store.$patch({ projectTypes: [{ id: 1 }, { id: 2 }] })
        store.destroy()
        expect(store.projectTypes).toEqual([])
      })

      it('resets isProjectTypeLoaded to false', () => {
        store.$patch({ isProjectTypeLoaded: true })
        store.destroy()
        expect(store.isProjectTypeLoaded).toBe(false)
      })

      it('can be called on already empty state without throwing', () => {
        expect(() => store.destroy()).not.toThrow()
        expect(store.projectTypes).toEqual([])
      })
    })
  })
})
