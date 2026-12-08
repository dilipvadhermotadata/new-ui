import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/data/product-catalog', () => ({
  transformProductCatalog: vi.fn((d) => ({ ...d, _transformed: true })),
  transformProductCatalogForServer: vi.fn((d) => ({ ...d, _server: true })),
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, val) => ({ field, op, val })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ type: 'flat', quals })),
}))

import api from '@api'
import {
  getProductCatalogsApi,
  createProductCatalogApi,
  updateProductCatalogApi,
  deleteProductCatalogApi,
} from '../product-catalog-api'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

describe('product-catalog-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getProductCatalogsApi', () => {
    it('calls api.post with correct URL', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getProductCatalogsApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/product/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
    })

    it('returns transformed items and total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1, name: 'Product A' }], totalCount: 1 })
      const result = await getProductCatalogsApi({}, 10, 0)
      expect(result.total).toBe(1)
      expect(result.items[0]._transformed).toBe(true)
    })

    it('uses default size 1000 when limit is undefined', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getProductCatalogsApi({}, undefined, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/product/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })

    it('passes additionalParams to request', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getProductCatalogsApi({}, 10, 0, { sort_by: 'name' })
      expect(api.post).toHaveBeenCalledWith(
        '/product/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ sort_by: 'name' }) })
      )
    })

    it('builds qualifications when displayName filter is provided', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getProductCatalogsApi({ displayName: 'test' }, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeDefined()
    })

    it('leaves qualDetails undefined when no filters', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getProductCatalogsApi({}, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeUndefined()
    })

    it('handles empty objectList gracefully', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getProductCatalogsApi({}, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('createProductCatalogApi', () => {
    it('calls api.post with correct URL', async () => {
      api.post.mockResolvedValue({ id: 1 })
      await createProductCatalogApi({ name: 'New Product' })
      expect(api.post).toHaveBeenCalledWith('/product', expect.any(Object), expect.any(Object))
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 1 })
      const result = await createProductCatalogApi({ name: 'New Product' })
      expect(result._transformed).toBe(true)
    })
  })

  describe('updateProductCatalogApi', () => {
    it('calls api.patch with correct URL including id', async () => {
      api.patch.mockResolvedValue({ id: 3 })
      await updateProductCatalogApi({ id: 3, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith('/product/3', expect.any(Object), expect.any(Object))
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 3 })
      const result = await updateProductCatalogApi({ id: 3 })
      expect(result._transformed).toBe(true)
    })
  })

  describe('deleteProductCatalogApi', () => {
    it('calls api.delete with correct URL', async () => {
      api.delete.mockResolvedValue({})
      await deleteProductCatalogApi(5)
      expect(api.delete).toHaveBeenCalledWith('/product/5', expect.any(Object))
    })
  })
})
