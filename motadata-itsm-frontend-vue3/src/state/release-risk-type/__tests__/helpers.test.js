import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getReleaseRiskTypeApi: vi.fn().mockResolvedValue([]),
}))

import { useReleaseRiskTypeComputed, useReleaseRiskTypeMethods } from '../helpers.js'
import { useReleaseRiskTypeStore } from '../releaseRiskTypeStore.js'

describe('Release Risk Type Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useReleaseRiskTypeComputed', () => {
    it('returns reactive releaseReleaseRiskTypes ref with initial empty array', () => {
      const { releaseReleaseRiskTypes } = useReleaseRiskTypeComputed()
      expect(releaseReleaseRiskTypes.value).toEqual([])
    })

    it('releaseReleaseRiskTypes ref updates reactively when store is patched', () => {
      const store = useReleaseRiskTypeStore()
      const { releaseReleaseRiskTypes } = useReleaseRiskTypeComputed()
      store.$patch({ releaseReleaseRiskTypes: [{ id: 1, name: 'Low Risk' }] })
      expect(releaseReleaseRiskTypes.value).toHaveLength(1)
    })

    it('returns releaseReleaseRiskTypeOptions getter ref with initial empty array', () => {
      const { releaseReleaseRiskTypeOptions } = useReleaseRiskTypeComputed()
      expect(releaseReleaseRiskTypeOptions.value).toEqual([])
    })

    it('releaseReleaseRiskTypeOptions ref reflects store state reactively', () => {
      const store = useReleaseRiskTypeStore()
      const { releaseReleaseRiskTypeOptions } = useReleaseRiskTypeComputed()
      store.$patch({
        releaseReleaseRiskTypes: [{ id: 1, name: 'Low Risk', color: '#0f0', archived: false }],
      })
      expect(releaseReleaseRiskTypeOptions.value).toHaveLength(1)
    })

    it('returns isReleaseRiskTypeLoadedOption getter ref with initial false', () => {
      const { isReleaseRiskTypeLoadedOption } = useReleaseRiskTypeComputed()
      expect(isReleaseRiskTypeLoadedOption.value).toBe(false)
    })

    it('isReleaseRiskTypeLoadedOption updates reactively when store is patched', () => {
      const store = useReleaseRiskTypeStore()
      const { isReleaseRiskTypeLoadedOption } = useReleaseRiskTypeComputed()
      store.$patch({ isReleaseRiskTypeLoaded: true })
      expect(isReleaseRiskTypeLoadedOption.value).toBe(true)
    })

    it('exposes releaseReleaseRiskTypes, releaseReleaseRiskTypeOptions, and isReleaseRiskTypeLoadedOption', () => {
      const computed = useReleaseRiskTypeComputed()
      expect(computed).toHaveProperty('releaseReleaseRiskTypes')
      expect(computed).toHaveProperty('releaseReleaseRiskTypeOptions')
      expect(computed).toHaveProperty('isReleaseRiskTypeLoadedOption')
    })
  })

  describe('useReleaseRiskTypeMethods', () => {
    it('exposes fetchReleaseRiskTypes function', () => {
      const methods = useReleaseRiskTypeMethods()
      expect(typeof methods.fetchReleaseRiskTypes).toBe('function')
    })

    it('exposes destroyReleaseRiskTypes function', () => {
      const methods = useReleaseRiskTypeMethods()
      expect(typeof methods.destroyReleaseRiskTypes).toBe('function')
    })

    it('destroyReleaseRiskTypes clears the store state', () => {
      const store = useReleaseRiskTypeStore()
      store.$patch({ releaseReleaseRiskTypes: [{ id: 1 }], isReleaseRiskTypeLoaded: true })
      const { destroyReleaseRiskTypes } = useReleaseRiskTypeMethods()
      destroyReleaseRiskTypes()
      expect(store.releaseReleaseRiskTypes).toEqual([])
      expect(store.isReleaseRiskTypeLoaded).toBe(false)
    })

    it('fetchReleaseRiskTypes updates store releaseReleaseRiskTypes', async () => {
      const { getReleaseRiskTypeApi } = await import('../api.js')
      getReleaseRiskTypeApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      const store = useReleaseRiskTypeStore()
      const { fetchReleaseRiskTypes } = useReleaseRiskTypeMethods()
      await fetchReleaseRiskTypes()
      expect(store.releaseReleaseRiskTypes).toHaveLength(2)
    })
  })
})
