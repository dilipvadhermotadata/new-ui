import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/data/product-vendor', () => ({
  transformProductVendor: vi.fn((d) => ({ ...d, _transformed: true })),
  transformProductVendorForServer: vi.fn((d) => ({ ...d, _server: true })),
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, val) => ({ field, op, val })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ type: 'flat', quals })),
}))

import api from '@api'
import {
  getProductVendorsApi,
  createProductVendorApi,
  updateProductVendorApi,
  deleteProductVendorApi,
  getLinkedProductsFromVendorIdApi,
} from '../product-vendor-api'

describe('product-vendor-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getProductVendorsApi', () => {
    it('calls api.post with correct URL', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getProductVendorsApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/productvendor/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
    })

    it('returns transformed items and total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 3 })
      const result = await getProductVendorsApi({}, 10, 0)
      expect(result.total).toBe(3)
      expect(result.items[0]._transformed).toBe(true)
    })

    it('uses default size 1000 when limit is undefined', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getProductVendorsApi({}, undefined, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/productvendor/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })

    it('builds qualifications when displayName filter is provided', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getProductVendorsApi({ displayName: 'test' }, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeDefined()
    })

    it('leaves qualDetails undefined when no filters', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getProductVendorsApi({}, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeUndefined()
    })
  })

  describe('createProductVendorApi', () => {
    it('calls api.post with correct URL', async () => {
      api.post.mockResolvedValue({ id: 1 })
      await createProductVendorApi({ productId: 1, vendorId: 2 }, 'vendor')
      expect(api.post).toHaveBeenCalledWith(
        '/productvendor',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 1 })
      const result = await createProductVendorApi({ productId: 1 }, 'vendor')
      expect(result._transformed).toBe(true)
    })
  })

  describe('updateProductVendorApi', () => {
    it('calls api.patch with correct URL including id', async () => {
      api.patch.mockResolvedValue({ id: 5 })
      await updateProductVendorApi({ id: 5, price: 100 }, 'vendor')
      expect(api.patch).toHaveBeenCalledWith(
        '/productvendor/5',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 5 })
      const result = await updateProductVendorApi({ id: 5 }, 'vendor')
      expect(result._transformed).toBe(true)
    })
  })

  describe('deleteProductVendorApi', () => {
    it('calls api.delete with correct URL', async () => {
      api.delete.mockResolvedValue({})
      await deleteProductVendorApi(7, 'vendor')
      expect(api.delete).toHaveBeenCalledWith('/productvendor/7', expect.any(Object))
    })
  })

  describe('getLinkedProductsFromVendorIdApi', () => {
    it('calls api.post with correct URL containing vendorId and currencyId', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getLinkedProductsFromVendorIdApi(10, 2, {}, 20, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/productvendor/10/2/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 20 } })
      )
    })

    it('returns transformed items and total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 5 })
      const result = await getLinkedProductsFromVendorIdApi(10, 2, {}, 20, 0)
      expect(result.total).toBe(5)
      expect(result.items[0]._transformed).toBe(true)
    })
  })
})
