import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  fetchSoftwareTypeApi: vi.fn().mockResolvedValue([]),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('@constants', () => ({
  default: {},
}))

import { useSoftwareTypeComputed, useSoftwareTypeMethods } from '../helpers.js'
import { useSoftwareTypeStore } from '../softwareTypeStore.js'

describe('Software Type Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useSoftwareTypeComputed', () => {
    it('returns reactive softwareTypes ref with initial empty array', () => {
      const { softwareTypes } = useSoftwareTypeComputed()
      expect(softwareTypes.value).toEqual([])
    })

    it('softwareTypes ref updates reactively when store is patched', () => {
      const store = useSoftwareTypeStore()
      const { softwareTypes } = useSoftwareTypeComputed()
      store.$patch({ softwareTypes: [{ id: 1, name: 'Freeware' }] })
      expect(softwareTypes.value).toHaveLength(1)
    })

    it('returns softwareTypeOptions getter ref with initial empty array', () => {
      const { softwareTypeOptions } = useSoftwareTypeComputed()
      expect(softwareTypeOptions.value).toEqual([])
    })

    it('softwareTypeOptions ref reflects store getter reactively', () => {
      const store = useSoftwareTypeStore()
      const { softwareTypeOptions } = useSoftwareTypeComputed()
      store.$patch({
        softwareTypes: [{ id: 1, name: 'Freeware', systemName: 'freeware', archived: false }],
      })
      expect(softwareTypeOptions.value).toHaveLength(1)
      expect(softwareTypeOptions.value[0]).toMatchObject({ key: 1, text: 'Freeware' })
    })

    it('exposes softwareTypes and softwareTypeOptions', () => {
      const computed = useSoftwareTypeComputed()
      expect(computed).toHaveProperty('softwareTypes')
      expect(computed).toHaveProperty('softwareTypeOptions')
    })
  })

  describe('useSoftwareTypeMethods', () => {
    it('exposes fetchSoftwareType function', () => {
      const methods = useSoftwareTypeMethods()
      expect(typeof methods.fetchSoftwareType).toBe('function')
    })

    it('exposes destroySoftwareType function', () => {
      const methods = useSoftwareTypeMethods()
      expect(typeof methods.destroySoftwareType).toBe('function')
    })

    it('destroySoftwareType clears the store state', () => {
      const store = useSoftwareTypeStore()
      store.$patch({ softwareTypes: [{ id: 1 }] })
      const { destroySoftwareType } = useSoftwareTypeMethods()
      destroySoftwareType()
      expect(store.softwareTypes).toEqual([])
    })

    it('fetchSoftwareType updates store softwareTypes', async () => {
      const { fetchSoftwareTypeApi } = await import('../api.js')
      fetchSoftwareTypeApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      const store = useSoftwareTypeStore()
      const { fetchSoftwareType } = useSoftwareTypeMethods()
      await fetchSoftwareType()
      expect(store.softwareTypes).toHaveLength(2)
    })
  })
})
