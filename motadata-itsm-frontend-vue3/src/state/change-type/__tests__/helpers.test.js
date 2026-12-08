import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getChangeTypeApi: vi.fn().mockResolvedValue([]),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

import { useChangeTypeComputed, useChangeTypeMethods } from '../helpers.js'
import { useChangeTypeStore } from '../changeTypeStore.js'

describe('Change Type Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useChangeTypeComputed', () => {
    it('returns reactive changeTypes ref with initial empty array', () => {
      const { changeTypes } = useChangeTypeComputed()
      expect(changeTypes.value).toEqual([])
    })

    it('changeTypes ref updates reactively when store is patched', () => {
      const store = useChangeTypeStore()
      const { changeTypes } = useChangeTypeComputed()
      expect(changeTypes.value).toHaveLength(0)
      store.$patch({ changeTypes: [{ id: 1, name: 'Standard' }] })
      expect(changeTypes.value).toHaveLength(1)
    })

    it('returns isChangeTypeLoaded ref with initial false value', () => {
      const { isChangeTypeLoaded } = useChangeTypeComputed()
      expect(isChangeTypeLoaded.value).toBe(false)
    })

    it('isChangeTypeLoaded ref updates reactively when store is patched', () => {
      const store = useChangeTypeStore()
      const { isChangeTypeLoaded } = useChangeTypeComputed()
      store.$patch({ isChangeTypeLoaded: true })
      expect(isChangeTypeLoaded.value).toBe(true)
    })

    it('returns changeTypeOptions getter ref with initial empty array', () => {
      const { changeTypeOptions } = useChangeTypeComputed()
      expect(changeTypeOptions.value).toEqual([])
    })

    it('changeTypeOptions ref reflects store getter reactively', () => {
      const store = useChangeTypeStore()
      const { changeTypeOptions } = useChangeTypeComputed()
      store.$patch({
        changeTypes: [{ id: 1, name: 'Standard', color: '#aaa', archived: false }],
      })
      expect(changeTypeOptions.value).toHaveLength(1)
    })

    it('returns changeTypeColorsMap getter ref', () => {
      const { changeTypeColorsMap } = useChangeTypeComputed()
      expect(changeTypeColorsMap.value).toEqual({})
    })

    it('changeTypeColorsMap ref updates reactively', () => {
      const store = useChangeTypeStore()
      const { changeTypeColorsMap } = useChangeTypeComputed()
      store.$patch({ changeTypes: [{ id: 3, color: '#ff0000' }] })
      expect(changeTypeColorsMap.value[3]).toBe('#ff0000')
    })

    it('exposes changeTypes, isChangeTypeLoaded, changeTypeOptions, and changeTypeColorsMap', () => {
      const computed = useChangeTypeComputed()
      expect(computed).toHaveProperty('changeTypes')
      expect(computed).toHaveProperty('isChangeTypeLoaded')
      expect(computed).toHaveProperty('changeTypeOptions')
      expect(computed).toHaveProperty('changeTypeColorsMap')
    })
  })

  describe('useChangeTypeMethods', () => {
    it('exposes initChangeTypes function', () => {
      const methods = useChangeTypeMethods()
      expect(typeof methods.initChangeTypes).toBe('function')
    })

    it('exposes fetchChangeTypes function', () => {
      const methods = useChangeTypeMethods()
      expect(typeof methods.fetchChangeTypes).toBe('function')
    })

    it('exposes destroyChangeTypes function', () => {
      const methods = useChangeTypeMethods()
      expect(typeof methods.destroyChangeTypes).toBe('function')
    })

    it('destroyChangeTypes clears the store state', () => {
      const store = useChangeTypeStore()
      store.$patch({ changeTypes: [{ id: 1 }], isChangeTypeLoaded: true })
      const { destroyChangeTypes } = useChangeTypeMethods()
      destroyChangeTypes()
      expect(store.changeTypes).toEqual([])
      expect(store.isChangeTypeLoaded).toBe(false)
    })

    it('fetchChangeTypes updates store changeTypes', async () => {
      const { getChangeTypeApi } = await import('../api.js')
      getChangeTypeApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      const store = useChangeTypeStore()
      const { fetchChangeTypes } = useChangeTypeMethods()
      await fetchChangeTypes()
      expect(store.changeTypes).toHaveLength(2)
    })
  })
})
