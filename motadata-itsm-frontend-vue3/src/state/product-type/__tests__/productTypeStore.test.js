import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getProductTypeApi: vi.fn().mockResolvedValue([]),
}))

import { useProductTypeStore } from '../productTypeStore.js'

describe('useProductTypeStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useProductTypeStore()
  })

  describe('initial state', () => {
    it('has empty productType array', () => {
      expect(store.productType).toEqual([])
    })

    it('has isTypesLoaded set to false', () => {
      expect(store.isTypesLoaded).toBe(false)
    })
  })

  describe('getters', () => {
    it('productTypeOptions returns empty array when no productType', () => {
      expect(store.productTypeOptions).toEqual([])
    })

    it('productTypeOptions returns productType directly', () => {
      const types = [
        { key: 1, text: 'Hardware', archived: false },
        { key: 2, text: 'Software', archived: false },
      ]
      store.$patch({ productType: types })
      expect(store.productTypeOptions).toEqual(types)
    })

    it('isProductTypeLoaded returns false initially', () => {
      expect(store.isProductTypeLoaded).toBe(false)
    })

    it('isProductTypeLoaded returns true after patch', () => {
      store.$patch({ isTypesLoaded: true })
      expect(store.isProductTypeLoaded).toBe(true)
    })
  })

  describe('actions', () => {
    describe('init', () => {
      it('does not throw when called', async () => {
        await expect(store.init()).resolves.not.toThrow()
      })

      it('does not call getProductTypeApi (init is a no-op)', async () => {
        const { getProductTypeApi } = await import('../api.js')
        await store.init()
        expect(getProductTypeApi).not.toHaveBeenCalled()
      })
    })

    describe('fetch', () => {
      it('calls getProductTypeApi with archived: true', async () => {
        const { getProductTypeApi } = await import('../api.js')
        await store.fetch()
        expect(getProductTypeApi).toHaveBeenCalledWith(true)
      })

      it('updates productType with returned data', async () => {
        const { getProductTypeApi } = await import('../api.js')
        getProductTypeApi.mockResolvedValueOnce([
          { key: 1, text: 'Hardware' },
          { key: 2, text: 'Software' },
        ])
        await store.fetch()
        expect(store.productType).toHaveLength(2)
      })

      it('sets isTypesLoaded to true', async () => {
        const { getProductTypeApi } = await import('../api.js')
        getProductTypeApi.mockResolvedValueOnce([])
        await store.fetch()
        expect(store.isTypesLoaded).toBe(true)
      })

      it('replaces previous productType with new data', async () => {
        const { getProductTypeApi } = await import('../api.js')
        store.$patch({ productType: [{ key: 1 }, { key: 2 }] })
        getProductTypeApi.mockResolvedValueOnce([{ key: 99 }])
        await store.fetch()
        expect(store.productType).toHaveLength(1)
        expect(store.productType[0].key).toBe(99)
      })
    })

    describe('fetch de-duplication (Bug 49252)', () => {
      it('shares one request between concurrent callers', async () => {
        const { getProductTypeApi } = await import('../api.js')
        // FAILS on the pre-fix code: one request per product-type picker on screen.
        await Promise.all([store.fetch(), store.fetch(), store.fetch()])
        expect(getProductTypeApi).toHaveBeenCalledTimes(1)
      })

      it('refetches once the previous request has settled', async () => {
        const { getProductTypeApi } = await import('../api.js')
        await store.fetch()
        await store.fetch()
        expect(getProductTypeApi).toHaveBeenCalledTimes(2)
      })

      it('fetches again after destroy()', async () => {
        const { getProductTypeApi } = await import('../api.js')
        await store.fetch()
        store.destroy()
        await store.fetch()
        expect(getProductTypeApi).toHaveBeenCalledTimes(2)
        expect(store.isTypesLoaded).toBe(true)
      })

      it('retries on the next call after a failed request', async () => {
        const { getProductTypeApi } = await import('../api.js')
        getProductTypeApi.mockRejectedValueOnce(new Error('network'))
        await expect(store.fetch()).rejects.toThrow('network')
        await store.fetch()
        expect(getProductTypeApi).toHaveBeenCalledTimes(2)
        expect(store.isTypesLoaded).toBe(true)
      })
    })

    describe('destroy', () => {
      it('clears productType state', () => {
        store.$patch({ productType: [{ key: 1 }, { key: 2 }] })
        store.destroy()
        expect(store.productType).toEqual([])
      })

      it('resets isTypesLoaded to false', () => {
        store.$patch({ isTypesLoaded: true })
        store.destroy()
        expect(store.isTypesLoaded).toBe(false)
      })

      it('can be called on already empty state without throwing', () => {
        expect(() => store.destroy()).not.toThrow()
        expect(store.productType).toEqual([])
      })
    })
  })
})
