import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
  },
}))

vi.mock('../api.js', () => ({
  getFieldMappingApi: vi.fn().mockResolvedValue([]),
}))

import { useFieldMappingComputed, useFieldMappingMethods } from '../helpers.js'
import { useFieldMappingStore } from '../fieldMappingStore.js'

describe('Field Mapping Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useFieldMappingComputed', () => {
    describe('without moduleName', () => {
      it('requestFieldMapping ref is reactive to store changes', () => {
        const store = useFieldMappingStore()
        const { requestFieldMapping } = useFieldMappingComputed()
        expect(requestFieldMapping.value).toEqual([])
        store.$patch({ fieldMapping: { request: [{ fieldName: 'status' }] } })
        expect(requestFieldMapping.value).toEqual([{ fieldName: 'status' }])
      })

      it('returns requestFieldMapping when no moduleName given', () => {
        const result = useFieldMappingComputed()
        expect(result).toHaveProperty('requestFieldMapping')
      })
    })

    describe('with moduleName', () => {
      it('returns fieldMapping as plain value for the given module', () => {
        const store = useFieldMappingStore()
        store.$patch({ fieldMapping: { problem: [{ fieldName: 'priority' }] } })
        const result = useFieldMappingComputed('problem')
        expect(result).toHaveProperty('fieldMapping')
        expect(result.fieldMapping).toEqual([{ fieldName: 'priority' }])
      })

      it('returns empty array for unknown module', () => {
        const result = useFieldMappingComputed('change')
        expect(result.fieldMapping).toEqual([])
      })
    })
  })

  describe('useFieldMappingMethods', () => {
    it('exposes fetchFieldMapping function', () => {
      const methods = useFieldMappingMethods()
      expect(typeof methods.fetchFieldMapping).toBe('function')
    })

    it('exposes requestFieldMappingFetch function', () => {
      const methods = useFieldMappingMethods()
      expect(typeof methods.requestFieldMappingFetch).toBe('function')
    })

    it('exposes destroyFieldMapping function', () => {
      const methods = useFieldMappingMethods()
      expect(typeof methods.destroyFieldMapping).toBe('function')
    })

    it('destroyFieldMapping clears the store', () => {
      const store = useFieldMappingStore()
      store.$patch({ fieldMapping: { request: [{ fieldName: 'status' }] } })
      const { destroyFieldMapping } = useFieldMappingMethods()
      destroyFieldMapping()
      expect(store.fieldMapping).toEqual({})
    })

    it('fetchFieldMapping calls getFieldMappingApi', async () => {
      const { getFieldMappingApi } = await import('../api.js')
      getFieldMappingApi.mockResolvedValueOnce([{ fieldName: 'status' }])
      const { fetchFieldMapping } = useFieldMappingMethods()
      await fetchFieldMapping('request')
      expect(getFieldMappingApi).toHaveBeenCalledWith('request', {})
    })

    it('requestFieldMappingFetch calls getFieldMappingApi with request', async () => {
      const { getFieldMappingApi } = await import('../api.js')
      getFieldMappingApi.mockResolvedValueOnce([])
      const { requestFieldMappingFetch } = useFieldMappingMethods()
      await requestFieldMappingFetch()
      expect(getFieldMappingApi).toHaveBeenCalledWith('request', {})
    })
  })
})
