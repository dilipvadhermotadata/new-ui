import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getRiskTypeApi: vi.fn().mockResolvedValue([]),
}))

import { useRiskTypeStore } from '../riskTypeStore.js'

describe('useRiskTypeStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useRiskTypeStore()
  })

  describe('initial state', () => {
    it('has empty riskTypes array', () => {
      expect(store.riskTypes).toEqual([])
    })

    it('has isRiskTypeLoaded set to false', () => {
      expect(store.isRiskTypeLoaded).toBe(false)
    })
  })

  describe('getters', () => {
    it('riskTypeOptions returns empty array when no riskTypes', () => {
      expect(store.riskTypeOptions).toEqual([])
    })

    it('riskTypeOptions returns riskTypes directly', () => {
      const types = [
        { id: 1, name: 'Low Risk', color: '#0f0', archived: false },
        { id: 2, name: 'High Risk', color: '#f00', archived: false },
      ]
      store.$patch({ riskTypes: types })
      expect(store.riskTypeOptions).toEqual(types)
    })

    it('isRiskTypeLoadedOption returns false initially', () => {
      expect(store.isRiskTypeLoadedOption).toBe(false)
    })

    it('isRiskTypeLoadedOption returns true after patch', () => {
      store.$patch({ isRiskTypeLoaded: true })
      expect(store.isRiskTypeLoadedOption).toBe(true)
    })
  })

  describe('actions', () => {
    describe('fetch', () => {
      it('calls getRiskTypeApi with archived: true', async () => {
        const { getRiskTypeApi } = await import('../api.js')
        await store.fetch()
        expect(getRiskTypeApi).toHaveBeenCalledWith(true)
      })

      it('updates riskTypes with returned data', async () => {
        const { getRiskTypeApi } = await import('../api.js')
        getRiskTypeApi.mockResolvedValueOnce([
          { id: 1, name: 'Low Risk' },
          { id: 2, name: 'High Risk' },
        ])
        await store.fetch()
        expect(store.riskTypes).toHaveLength(2)
      })

      it('sets isRiskTypeLoaded to true', async () => {
        const { getRiskTypeApi } = await import('../api.js')
        getRiskTypeApi.mockResolvedValueOnce([])
        await store.fetch()
        expect(store.isRiskTypeLoaded).toBe(true)
      })

      it('replaces previous riskTypes with new data', async () => {
        const { getRiskTypeApi } = await import('../api.js')
        store.$patch({ riskTypes: [{ id: 1 }, { id: 2 }] })
        getRiskTypeApi.mockResolvedValueOnce([{ id: 99 }])
        await store.fetch()
        expect(store.riskTypes).toHaveLength(1)
        expect(store.riskTypes[0].id).toBe(99)
      })
    })

    describe('destroy', () => {
      it('clears riskTypes state', () => {
        store.$patch({ riskTypes: [{ id: 1 }, { id: 2 }] })
        store.destroy()
        expect(store.riskTypes).toEqual([])
      })

      it('resets isRiskTypeLoaded to false', () => {
        store.$patch({ isRiskTypeLoaded: true })
        store.destroy()
        expect(store.isRiskTypeLoaded).toBe(false)
      })

      it('can be called on already empty state without throwing', () => {
        expect(() => store.destroy()).not.toThrow()
        expect(store.riskTypes).toEqual([])
      })
    })
  })
})
