import { describe, it, expect, vi, beforeEach } from 'vitest'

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

vi.mock('@/data/product-type', () => ({
  transformProductType: vi.fn((d) => ({ ...d, transformed: true })),
  transformProductTypeForServer: vi.fn((d) => ({ ...d, server: true })),
}))

// product-type-api.js uses 'import api from @/api' → use @api mock
import api from '@api'
import {
  getProductTypesApi,
  createProductTypeApi,
  updateProductTypeApi,
  deleteProductTypeApi,
} from '../../api/product-type-api'

describe('product-type-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getProductTypesApi', () => {
    it('posts to /producttype/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getProductTypesApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/producttype/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('returns items mapped through transformProductType', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
      const result = await getProductTypesApi({}, 10, 0)
      expect(result.items).toHaveLength(2)
      result.items.forEach((item) => expect(item.transformed).toBe(true))
    })

    it('builds qualDetails when filter has name', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getProductTypesApi({ name: 'Hardware' }, 10, 0)
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[1]).toHaveProperty('qualDetails')
    })

    it('does not build qualDetails when filter is empty', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getProductTypesApi({}, 10, 0)
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[1].qualDetails).toBeUndefined()
    })

    it('uses defaults when limit/offset not provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getProductTypesApi({})
      expect(api.post).toHaveBeenCalledWith(
        '/producttype/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0, size: 1000 }) })
      )
    })

    it('handles null objectList', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getProductTypesApi({}, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('createProductTypeApi', () => {
    it('posts to /producttype', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createProductTypeApi({ name: 'Hardware' })
      expect(api.post).toHaveBeenCalledWith('/producttype', expect.any(Object), expect.any(Object))
    })

    it('returns transformed result', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createProductTypeApi({ name: 'Hardware' })
      expect(result.transformed).toBe(true)
    })
  })

  describe('updateProductTypeApi', () => {
    it('patches to /producttype/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 4 })
      await updateProductTypeApi({ id: 4, name: 'Software' })
      expect(api.patch).toHaveBeenCalledWith(
        '/producttype/4',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns transformed result', async () => {
      api.patch.mockResolvedValueOnce({ id: 4 })
      const result = await updateProductTypeApi({ id: 4 })
      expect(result.transformed).toBe(true)
    })
  })

  describe('deleteProductTypeApi', () => {
    it('deletes to /producttype/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteProductTypeApi(6)
      expect(api.delete).toHaveBeenCalledWith('/producttype/6', expect.any(Object))
    })
  })
})
