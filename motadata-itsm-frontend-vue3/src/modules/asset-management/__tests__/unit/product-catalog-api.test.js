import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((f, op, v) => ({ field: f, op, value: v })),
  buildNameFilterQuery: vi.fn((n) => ({ name: n })),
  transformAvailableQualification: vi.fn((d) => d),
  transformBatchQualForServer: vi.fn((q, op) => ({ batch: q, op })),
}))

vi.mock('@/data/product-catalog', () => ({
  transformProductCatalog: vi.fn((d) => ({ ...d, transformed: true })),
  transformProductCatalogForServer: vi.fn((d) => ({ ...d, server: true })),
}))

// product-catalog-api.js uses 'import api from @/api' → use @api mock
import api from '@api'
import {
  getProductCatalogsApi,
  createProductCatalogApi,
  updateProductCatalogApi,
  deleteProductCatalogApi,
} from '../../api/product-catalog-api'

describe('product-catalog-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getProductCatalogsApi', () => {
    it('posts to /product/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getProductCatalogsApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/product/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('returns items mapped through transformProductCatalog', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
      const result = await getProductCatalogsApi({}, 10, 0)
      expect(result.items).toHaveLength(2)
      result.items.forEach((item) => expect(item.transformed).toBe(true))
    })

    it('uses defaults when limit/offset not provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getProductCatalogsApi({})
      expect(api.post).toHaveBeenCalledWith(
        '/product/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0, size: 1000 }) })
      )
    })

    it('builds qualifications when filter has displayName', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getProductCatalogsApi({ displayName: 'Laptop' }, 10, 0)
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[1]).toHaveProperty('qualDetails')
    })

    it('does not build qualifications when filter is empty', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getProductCatalogsApi({}, 10, 0)
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[1].qualDetails).toBeUndefined()
    })

    it('passes additionalParams to query params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getProductCatalogsApi({}, 10, 0, { sort_by: 'name' })
      expect(api.post).toHaveBeenCalledWith(
        '/product/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ sort_by: 'name' }),
        })
      )
    })
  })

  describe('createProductCatalogApi', () => {
    it('posts to /product', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createProductCatalogApi({ displayName: 'Laptop Pro' })
      expect(api.post).toHaveBeenCalledWith('/product', expect.any(Object), expect.any(Object))
    })

    it('returns transformed result', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createProductCatalogApi({ displayName: 'Laptop Pro' })
      expect(result.transformed).toBe(true)
    })
  })

  describe('updateProductCatalogApi', () => {
    it('patches to /product/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 4 })
      await updateProductCatalogApi({ id: 4, displayName: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith('/product/4', expect.any(Object), expect.any(Object))
    })

    it('returns transformed result', async () => {
      api.patch.mockResolvedValueOnce({ id: 4 })
      const result = await updateProductCatalogApi({ id: 4 })
      expect(result.transformed).toBe(true)
    })
  })

  describe('deleteProductCatalogApi', () => {
    it('deletes to /product/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteProductCatalogApi(6)
      expect(api.delete).toHaveBeenCalledWith('/product/6', expect.any(Object))
    })
  })
})
