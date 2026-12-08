import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getReleaseTypeApi: vi.fn().mockResolvedValue([]),
}))

import { useReleaseTypeComputed, useReleaseTypeMethods } from '../helpers.js'
import { useReleaseTypeStore } from '../releaseTypeStore.js'

describe('Release Type Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useReleaseTypeComputed', () => {
    it('returns reactive releaseTypes ref with initial empty array', () => {
      const { releaseTypes } = useReleaseTypeComputed()
      expect(releaseTypes.value).toEqual([])
    })

    it('releaseTypes ref updates reactively when store is patched', () => {
      const store = useReleaseTypeStore()
      const { releaseTypes } = useReleaseTypeComputed()
      store.$patch({ releaseTypes: [{ id: 1, name: 'Major' }] })
      expect(releaseTypes.value).toHaveLength(1)
    })

    it('returns releaseTypeOptions getter ref with initial empty array', () => {
      const { releaseTypeOptions } = useReleaseTypeComputed()
      expect(releaseTypeOptions.value).toEqual([])
    })

    it('releaseTypeOptions ref reflects store state reactively', () => {
      const store = useReleaseTypeStore()
      const { releaseTypeOptions } = useReleaseTypeComputed()
      store.$patch({
        releaseTypes: [{ id: 1, name: 'Major', color: '#abc', archived: false }],
      })
      expect(releaseTypeOptions.value).toHaveLength(1)
    })

    it('returns isReleaseTypeLoadedOption getter ref with initial false', () => {
      const { isReleaseTypeLoadedOption } = useReleaseTypeComputed()
      expect(isReleaseTypeLoadedOption.value).toBe(false)
    })

    it('isReleaseTypeLoadedOption updates reactively when store is patched', () => {
      const store = useReleaseTypeStore()
      const { isReleaseTypeLoadedOption } = useReleaseTypeComputed()
      store.$patch({ isReleaseTypeLoaded: true })
      expect(isReleaseTypeLoadedOption.value).toBe(true)
    })

    it('exposes releaseTypes, releaseTypeOptions, and isReleaseTypeLoadedOption', () => {
      const computed = useReleaseTypeComputed()
      expect(computed).toHaveProperty('releaseTypes')
      expect(computed).toHaveProperty('releaseTypeOptions')
      expect(computed).toHaveProperty('isReleaseTypeLoadedOption')
    })
  })

  describe('useReleaseTypeMethods', () => {
    it('exposes fetchReleaseTypes function', () => {
      const methods = useReleaseTypeMethods()
      expect(typeof methods.fetchReleaseTypes).toBe('function')
    })

    it('exposes destroyReleaseTypes function', () => {
      const methods = useReleaseTypeMethods()
      expect(typeof methods.destroyReleaseTypes).toBe('function')
    })

    it('destroyReleaseTypes clears the store state', () => {
      const store = useReleaseTypeStore()
      store.$patch({ releaseTypes: [{ id: 1 }], isReleaseTypeLoaded: true })
      const { destroyReleaseTypes } = useReleaseTypeMethods()
      destroyReleaseTypes()
      expect(store.releaseTypes).toEqual([])
      expect(store.isReleaseTypeLoaded).toBe(false)
    })

    it('fetchReleaseTypes updates store releaseTypes', async () => {
      const { getReleaseTypeApi } = await import('../api.js')
      getReleaseTypeApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      const store = useReleaseTypeStore()
      const { fetchReleaseTypes } = useReleaseTypeMethods()
      await fetchReleaseTypes()
      expect(store.releaseTypes).toHaveLength(2)
    })
  })
})
