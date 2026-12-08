import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getProjectRiskTypeApi: vi.fn().mockResolvedValue([]),
}))

import { useProjectRiskTypeStore } from '../projectRiskTypeStore.js'

describe('useProjectRiskTypeStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useProjectRiskTypeStore()
  })

  describe('initial state', () => {
    it('has empty projectRiskTypes array', () => {
      expect(store.projectRiskTypes).toEqual([])
    })

    it('has isProjectRiskTypeLoaded set to false', () => {
      expect(store.isProjectRiskTypeLoaded).toBe(false)
    })
  })

  describe('getters', () => {
    it('projectRiskTypeOptions returns empty array when no projectRiskTypes', () => {
      expect(store.projectRiskTypeOptions).toEqual([])
    })

    it('projectRiskTypeOptions returns projectRiskTypes directly', () => {
      const types = [
        { id: 1, name: 'Low', color: '#0f0', archived: false },
        { id: 2, name: 'High', color: '#f00', archived: false },
      ]
      store.$patch({ projectRiskTypes: types })
      expect(store.projectRiskTypeOptions).toEqual(types)
    })

    it('isProjectRiskTypeLoadedOption returns false initially', () => {
      expect(store.isProjectRiskTypeLoadedOption).toBe(false)
    })

    it('isProjectRiskTypeLoadedOption returns true after patch', () => {
      store.$patch({ isProjectRiskTypeLoaded: true })
      expect(store.isProjectRiskTypeLoadedOption).toBe(true)
    })
  })

  describe('actions', () => {
    describe('fetch', () => {
      it('calls getProjectRiskTypeApi with archived: true', async () => {
        const { getProjectRiskTypeApi } = await import('../api.js')
        await store.fetch()
        expect(getProjectRiskTypeApi).toHaveBeenCalledWith(true)
      })

      it('updates projectRiskTypes with returned data', async () => {
        const { getProjectRiskTypeApi } = await import('../api.js')
        getProjectRiskTypeApi.mockResolvedValueOnce([
          { id: 1, name: 'Low' },
          { id: 2, name: 'High' },
        ])
        await store.fetch()
        expect(store.projectRiskTypes).toHaveLength(2)
      })

      it('sets isProjectRiskTypeLoaded to true', async () => {
        const { getProjectRiskTypeApi } = await import('../api.js')
        getProjectRiskTypeApi.mockResolvedValueOnce([])
        await store.fetch()
        expect(store.isProjectRiskTypeLoaded).toBe(true)
      })

      it('replaces previous projectRiskTypes with new data', async () => {
        const { getProjectRiskTypeApi } = await import('../api.js')
        store.$patch({ projectRiskTypes: [{ id: 1 }, { id: 2 }] })
        getProjectRiskTypeApi.mockResolvedValueOnce([{ id: 99 }])
        await store.fetch()
        expect(store.projectRiskTypes).toHaveLength(1)
        expect(store.projectRiskTypes[0].id).toBe(99)
      })
    })

    describe('destroy', () => {
      it('clears projectRiskTypes state', () => {
        store.$patch({ projectRiskTypes: [{ id: 1 }, { id: 2 }] })
        store.destroy()
        expect(store.projectRiskTypes).toEqual([])
      })

      it('resets isProjectRiskTypeLoaded to false', () => {
        store.$patch({ isProjectRiskTypeLoaded: true })
        store.destroy()
        expect(store.isProjectRiskTypeLoaded).toBe(false)
      })

      it('can be called on already empty state without throwing', () => {
        expect(() => store.destroy()).not.toThrow()
        expect(store.projectRiskTypes).toEqual([])
      })
    })
  })
})
