import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getReleaseReasonTypeApi: vi.fn().mockResolvedValue([]),
}))

import { useReleaseReasonTypeComputed, useReleaseReasonTypeMethods } from '../helpers.js'
import { useReleaseReasonTypeStore } from '../releaseReasonTypeStore.js'

describe('Release Reason Type Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useReleaseReasonTypeComputed', () => {
    it('returns reactive releaseReasonTypes ref with initial empty array', () => {
      const { releaseReasonTypes } = useReleaseReasonTypeComputed()
      expect(releaseReasonTypes.value).toEqual([])
    })

    it('releaseReasonTypes ref updates reactively when store is patched', () => {
      const store = useReleaseReasonTypeStore()
      const { releaseReasonTypes } = useReleaseReasonTypeComputed()
      store.$patch({ releaseReasonTypes: [{ id: 1, name: 'Bug Fix' }] })
      expect(releaseReasonTypes.value).toHaveLength(1)
    })

    it('returns releaseReasonTypeOptions getter ref with initial empty array', () => {
      const { releaseReasonTypeOptions } = useReleaseReasonTypeComputed()
      expect(releaseReasonTypeOptions.value).toEqual([])
    })

    it('releaseReasonTypeOptions ref reflects store state reactively', () => {
      const store = useReleaseReasonTypeStore()
      const { releaseReasonTypeOptions } = useReleaseReasonTypeComputed()
      store.$patch({
        releaseReasonTypes: [{ id: 1, name: 'Bug Fix', color: '#abc', archived: false }],
      })
      expect(releaseReasonTypeOptions.value).toHaveLength(1)
    })

    it('returns isReleaseReasonTypeLoadedOption getter ref with initial false', () => {
      const { isReleaseReasonTypeLoadedOption } = useReleaseReasonTypeComputed()
      expect(isReleaseReasonTypeLoadedOption.value).toBe(false)
    })

    it('isReleaseReasonTypeLoadedOption updates reactively when store is patched', () => {
      const store = useReleaseReasonTypeStore()
      const { isReleaseReasonTypeLoadedOption } = useReleaseReasonTypeComputed()
      store.$patch({ isReleaseReasonTypeLoaded: true })
      expect(isReleaseReasonTypeLoadedOption.value).toBe(true)
    })

    it('exposes releaseReasonTypes, releaseReasonTypeOptions, and isReleaseReasonTypeLoadedOption', () => {
      const computed = useReleaseReasonTypeComputed()
      expect(computed).toHaveProperty('releaseReasonTypes')
      expect(computed).toHaveProperty('releaseReasonTypeOptions')
      expect(computed).toHaveProperty('isReleaseReasonTypeLoadedOption')
    })
  })

  describe('useReleaseReasonTypeMethods', () => {
    it('exposes fetchReleaseReasonTypes function', () => {
      const methods = useReleaseReasonTypeMethods()
      expect(typeof methods.fetchReleaseReasonTypes).toBe('function')
    })

    it('exposes destroyReleaseReasonTypes function', () => {
      const methods = useReleaseReasonTypeMethods()
      expect(typeof methods.destroyReleaseReasonTypes).toBe('function')
    })

    it('destroyReleaseReasonTypes clears the store state', () => {
      const store = useReleaseReasonTypeStore()
      store.$patch({ releaseReasonTypes: [{ id: 1 }], isReleaseReasonTypeLoaded: true })
      const { destroyReleaseReasonTypes } = useReleaseReasonTypeMethods()
      destroyReleaseReasonTypes()
      expect(store.releaseReasonTypes).toEqual([])
      expect(store.isReleaseReasonTypeLoaded).toBe(false)
    })

    it('fetchReleaseReasonTypes updates store releaseReasonTypes', async () => {
      const { getReleaseReasonTypeApi } = await import('../api.js')
      getReleaseReasonTypeApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      const store = useReleaseReasonTypeStore()
      const { fetchReleaseReasonTypes } = useReleaseReasonTypeMethods()
      await fetchReleaseReasonTypes()
      expect(store.releaseReasonTypes).toHaveLength(2)
    })
  })
})
