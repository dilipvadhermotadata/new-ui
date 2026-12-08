import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getReasonTypeApi: vi.fn().mockResolvedValue([]),
}))

import { useReasonTypeComputed, useReasonTypeMethods } from '../helpers.js'
import { useReasonTypeStore } from '../reasonTypeStore.js'

describe('Reason Type Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useReasonTypeComputed', () => {
    it('returns reactive reasonTypes ref with initial empty array', () => {
      const { reasonTypes } = useReasonTypeComputed()
      expect(reasonTypes.value).toEqual([])
    })

    it('reasonTypes ref updates reactively when store is patched', () => {
      const store = useReasonTypeStore()
      const { reasonTypes } = useReasonTypeComputed()
      store.$patch({ reasonTypes: [{ id: 1, name: 'User Error' }] })
      expect(reasonTypes.value).toHaveLength(1)
    })

    it('returns reasonTypeOptions getter ref with initial empty array', () => {
      const { reasonTypeOptions } = useReasonTypeComputed()
      expect(reasonTypeOptions.value).toEqual([])
    })

    it('reasonTypeOptions ref reflects store state reactively', () => {
      const store = useReasonTypeStore()
      const { reasonTypeOptions } = useReasonTypeComputed()
      store.$patch({
        reasonTypes: [{ id: 1, name: 'User Error', color: '#aaa', archived: false }],
      })
      expect(reasonTypeOptions.value).toHaveLength(1)
    })

    it('returns isReasonTypeLoadedOption getter ref with initial false', () => {
      const { isReasonTypeLoadedOption } = useReasonTypeComputed()
      expect(isReasonTypeLoadedOption.value).toBe(false)
    })

    it('isReasonTypeLoadedOption updates reactively when store is patched', () => {
      const store = useReasonTypeStore()
      const { isReasonTypeLoadedOption } = useReasonTypeComputed()
      store.$patch({ isReasonTypeLoaded: true })
      expect(isReasonTypeLoadedOption.value).toBe(true)
    })

    it('exposes reasonTypes, reasonTypeOptions, and isReasonTypeLoadedOption', () => {
      const computed = useReasonTypeComputed()
      expect(computed).toHaveProperty('reasonTypes')
      expect(computed).toHaveProperty('reasonTypeOptions')
      expect(computed).toHaveProperty('isReasonTypeLoadedOption')
    })
  })

  describe('useReasonTypeMethods', () => {
    it('exposes fetchReasonTypes function', () => {
      const methods = useReasonTypeMethods()
      expect(typeof methods.fetchReasonTypes).toBe('function')
    })

    it('exposes destroyReasonTypes function', () => {
      const methods = useReasonTypeMethods()
      expect(typeof methods.destroyReasonTypes).toBe('function')
    })

    it('destroyReasonTypes clears the store state', () => {
      const store = useReasonTypeStore()
      store.$patch({ reasonTypes: [{ id: 1 }], isReasonTypeLoaded: true })
      const { destroyReasonTypes } = useReasonTypeMethods()
      destroyReasonTypes()
      expect(store.reasonTypes).toEqual([])
      expect(store.isReasonTypeLoaded).toBe(false)
    })

    it('fetchReasonTypes updates store reasonTypes', async () => {
      const { getReasonTypeApi } = await import('../api.js')
      getReasonTypeApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      const store = useReasonTypeStore()
      const { fetchReasonTypes } = useReasonTypeMethods()
      await fetchReasonTypes()
      expect(store.reasonTypes).toHaveLength(2)
    })
  })
})
