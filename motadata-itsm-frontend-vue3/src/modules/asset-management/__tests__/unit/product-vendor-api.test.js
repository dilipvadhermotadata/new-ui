import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((f, op, v) => ({ field: f, op, value: v })),
}))
vi.mock('@/data/product-vendor', () => ({
  transformProductVendor: vi.fn((d) => ({ ...d, transformed: true })),
  transformProductVendorForServer: vi.fn((d) => ({ ...d, server: true })),
}))

import Api from '@api'
import {
  getProductVendorsApi,
  createProductVendorApi,
  updateProductVendorApi,
  deleteProductVendorApi,
  getLinkedProductsFromVendorIdApi,
} from '../../api/product-vendor-api'

describe('product-vendor API', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('getProductVendorsApi posts to /productvendor/search/byqual', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getProductVendorsApi({}, 10, 0)
    expect(Api.post).toHaveBeenCalledWith(
      '/productvendor/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
    expect(result).toHaveProperty('items')
    expect(result).toHaveProperty('total', 1)
  })

  it('createProductVendorApi posts to /productvendor', async () => {
    Api.post.mockResolvedValueOnce({ id: 1 })
    await createProductVendorApi({ productId: 1, vendorId: 2 }, 'vendor')
    expect(Api.post).toHaveBeenCalledWith('/productvendor', expect.any(Object), expect.any(Object))
  })

  it('updateProductVendorApi patches /productvendor/:id', async () => {
    Api.patch.mockResolvedValueOnce({ id: 3 })
    await updateProductVendorApi({ id: 3, price: 100 }, 'vendor')
    expect(Api.patch).toHaveBeenCalledWith('/productvendor/3', expect.any(Object), expect.any(Object))
  })

  it('deleteProductVendorApi deletes /productvendor/:id', async () => {
    Api.delete.mockResolvedValueOnce({})
    await deleteProductVendorApi(5, 'vendor')
    expect(Api.delete).toHaveBeenCalledWith('/productvendor/5', expect.any(Object))
  })

  it('getLinkedProductsFromVendorIdApi posts to correct endpoint', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    const result = await getLinkedProductsFromVendorIdApi(10, 2, {}, 10, 0)
    expect(Api.post).toHaveBeenCalledWith(
      '/productvendor/10/2/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
    expect(result).toHaveProperty('items')
    expect(result).toHaveProperty('total', 0)
  })
})
