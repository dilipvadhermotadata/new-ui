import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getRiskTypeApi: vi.fn().mockResolvedValue([]),
}))

import { useRiskTypeComputed, useRiskTypeMethods } from '../helpers.js'
import { useRiskTypeStore } from '../riskTypeStore.js'

describe('Risk Type Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useRiskTypeComputed', () => {
    it('returns reactive riskTypes ref with initial empty array', () => {
      const { riskTypes } = useRiskTypeComputed()
      expect(riskTypes.value).toEqual([])
    })

    it('riskTypes ref updates reactively when store is patched', () => {
      const store = useRiskTypeStore()
      const { riskTypes } = useRiskTypeComputed()
      store.$patch({ riskTypes: [{ id: 1, name: 'Low Risk' }] })
      expect(riskTypes.value).toHaveLength(1)
    })

    it('returns riskTypeOptions getter ref with initial empty array', () => {
      const { riskTypeOptions } = useRiskTypeComputed()
      expect(riskTypeOptions.value).toEqual([])
    })

    it('riskTypeOptions ref reflects store state reactively', () => {
      const store = useRiskTypeStore()
      const { riskTypeOptions } = useRiskTypeComputed()
      store.$patch({
        riskTypes: [{ id: 1, name: 'Low Risk', color: '#0f0', archived: false }],
      })
      expect(riskTypeOptions.value).toHaveLength(1)
    })

    it('returns isRiskTypeLoadedOption getter ref with initial false', () => {
      const { isRiskTypeLoadedOption } = useRiskTypeComputed()
      expect(isRiskTypeLoadedOption.value).toBe(false)
    })

    it('isRiskTypeLoadedOption updates reactively when store is patched', () => {
      const store = useRiskTypeStore()
      const { isRiskTypeLoadedOption } = useRiskTypeComputed()
      store.$patch({ isRiskTypeLoaded: true })
      expect(isRiskTypeLoadedOption.value).toBe(true)
    })

    it('exposes riskTypes, riskTypeOptions, and isRiskTypeLoadedOption', () => {
      const computed = useRiskTypeComputed()
      expect(computed).toHaveProperty('riskTypes')
      expect(computed).toHaveProperty('riskTypeOptions')
      expect(computed).toHaveProperty('isRiskTypeLoadedOption')
    })
  })

  describe('useRiskTypeMethods', () => {
    it('exposes fetchRiskTypes function', () => {
      const methods = useRiskTypeMethods()
      expect(typeof methods.fetchRiskTypes).toBe('function')
    })

    it('exposes destroyRiskTypes function', () => {
      const methods = useRiskTypeMethods()
      expect(typeof methods.destroyRiskTypes).toBe('function')
    })

    it('destroyRiskTypes clears the store state', () => {
      const store = useRiskTypeStore()
      store.$patch({ riskTypes: [{ id: 1 }], isRiskTypeLoaded: true })
      const { destroyRiskTypes } = useRiskTypeMethods()
      destroyRiskTypes()
      expect(store.riskTypes).toEqual([])
      expect(store.isRiskTypeLoaded).toBe(false)
    })

    it('fetchRiskTypes updates store riskTypes', async () => {
      const { getRiskTypeApi } = await import('../api.js')
      getRiskTypeApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      const store = useRiskTypeStore()
      const { fetchRiskTypes } = useRiskTypeMethods()
      await fetchRiskTypes()
      expect(store.riskTypes).toHaveLength(2)
    })
  })
})
