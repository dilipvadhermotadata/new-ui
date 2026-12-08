import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getProductTypeApi: vi.fn().mockResolvedValue([]),
}))

import { useProductTypeComputed, useProductTypeMethods } from '../helpers.js'
import { useProductTypeStore } from '../productTypeStore.js'

describe('Product Type Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useProductTypeComputed', () => {
    it('returns reactive productType ref with initial empty array', () => {
      const { productType } = useProductTypeComputed()
      expect(productType.value).toEqual([])
    })

    it('productType ref updates reactively when store is patched', () => {
      const store = useProductTypeStore()
      const { productType } = useProductTypeComputed()
      store.$patch({ productType: [{ key: 1, text: 'Hardware' }] })
      expect(productType.value).toHaveLength(1)
    })

    it('returns productTypeOptions getter ref with initial empty array', () => {
      const { productTypeOptions } = useProductTypeComputed()
      expect(productTypeOptions.value).toEqual([])
    })

    it('productTypeOptions ref reflects store state reactively', () => {
      const store = useProductTypeStore()
      const { productTypeOptions } = useProductTypeComputed()
      store.$patch({
        productType: [{ key: 1, text: 'Hardware', archived: false }],
      })
      expect(productTypeOptions.value).toHaveLength(1)
    })

    it('returns isProductTypeLoaded getter ref with initial false', () => {
      const { isProductTypeLoaded } = useProductTypeComputed()
      expect(isProductTypeLoaded.value).toBe(false)
    })

    it('isProductTypeLoaded updates reactively when store is patched', () => {
      const store = useProductTypeStore()
      const { isProductTypeLoaded } = useProductTypeComputed()
      store.$patch({ isTypesLoaded: true })
      expect(isProductTypeLoaded.value).toBe(true)
    })

    it('exposes productType, productTypeOptions, and isProductTypeLoaded', () => {
      const computed = useProductTypeComputed()
      expect(computed).toHaveProperty('productType')
      expect(computed).toHaveProperty('productTypeOptions')
      expect(computed).toHaveProperty('isProductTypeLoaded')
    })
  })

  describe('useProductTypeMethods', () => {
    it('exposes fetchProductTypes function', () => {
      const methods = useProductTypeMethods()
      expect(typeof methods.fetchProductTypes).toBe('function')
    })

    it('exposes destroyProductTypes function', () => {
      const methods = useProductTypeMethods()
      expect(typeof methods.destroyProductTypes).toBe('function')
    })

    it('destroyProductTypes clears the store state', () => {
      const store = useProductTypeStore()
      store.$patch({ productType: [{ key: 1 }], isTypesLoaded: true })
      const { destroyProductTypes } = useProductTypeMethods()
      destroyProductTypes()
      expect(store.productType).toEqual([])
      expect(store.isTypesLoaded).toBe(false)
    })

    it('fetchProductTypes updates store productType', async () => {
      const { getProductTypeApi } = await import('../api.js')
      getProductTypeApi.mockResolvedValueOnce([{ key: 1 }, { key: 2 }])
      const store = useProductTypeStore()
      const { fetchProductTypes } = useProductTypeMethods()
      await fetchProductTypes()
      expect(store.productType).toHaveLength(2)
    })
  })
})
