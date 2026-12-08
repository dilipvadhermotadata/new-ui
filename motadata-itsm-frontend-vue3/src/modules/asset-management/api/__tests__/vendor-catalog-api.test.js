import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/data/vendor-catalog', () => ({
  transformVendorCatalog: vi.fn((d) => ({ ...d, _transformed: true })),
  transformVendorCatalogForServer: vi.fn((d) => ({ ...d, _server: true })),
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, val) => ({ field, op, val })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ type: 'flat', quals })),
}))
vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
  isLoggedIn: vi.fn(() => true),
}))
vi.mock('@/state/vendor/helpers', () => ({
  useVendorMethods: () => ({ invalidateVendors: invalidateVendors }),
}))

const invalidateVendors = vi.fn()

import api from '@api'
import {
  getVendorCatalogsApi,
  createVendorCatalogApi,
  updateVendorCatalogApi,
  deleteVendorCatalogApi,
} from '../vendor-catalog-api'

describe('vendor-catalog-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getVendorCatalogsApi', () => {
    it('calls api.post with correct URL for logged-in user', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getVendorCatalogsApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/vendor/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
    })

    it('returns transformed items and total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 2 })
      const result = await getVendorCatalogsApi({}, 10, 0)
      expect(result.total).toBe(2)
      expect(result.items[0]._transformed).toBe(true)
    })

    it('uses default size 1000 when limit is undefined', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getVendorCatalogsApi({}, undefined, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/vendor/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })

    it('builds qualifications when displayName filter is provided', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getVendorCatalogsApi({ displayName: 'Vendor A' }, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeDefined()
    })

    it('leaves qualDetails undefined when no filters', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getVendorCatalogsApi({}, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeUndefined()
    })

    it('passes additionalParams to request', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getVendorCatalogsApi({}, 10, 0, { sort_by: 'name' })
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.sort_by).toBe('name')
    })

    it('handles empty objectList gracefully', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getVendorCatalogsApi({}, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('createVendorCatalogApi', () => {
    it('invalidates the vendor store on create', async () => {
      api.post.mockResolvedValue({ id: 1 })
      await createVendorCatalogApi({ name: 'V' })
      expect(invalidateVendors).toHaveBeenCalled()
    })

    it('calls api.post with correct URL', async () => {
      api.post.mockResolvedValue({ id: 1 })
      await createVendorCatalogApi({ name: 'Vendor A' })
      expect(api.post).toHaveBeenCalledWith('/vendor', expect.any(Object), expect.any(Object))
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 1 })
      const result = await createVendorCatalogApi({ name: 'Vendor A' })
      expect(result._transformed).toBe(true)
    })
  })

  describe('updateVendorCatalogApi', () => {
    it('calls api.patch with correct URL including id', async () => {
      api.patch.mockResolvedValue({ id: 4 })
      await updateVendorCatalogApi({ id: 4, name: 'Updated Vendor' })
      expect(api.patch).toHaveBeenCalledWith('/vendor/4', expect.any(Object), expect.any(Object))
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 4 })
      const result = await updateVendorCatalogApi({ id: 4 })
      expect(result._transformed).toBe(true)
    })
  })

  describe('deleteVendorCatalogApi', () => {
    it('calls api.delete with correct URL', async () => {
      api.delete.mockResolvedValue({})
      await deleteVendorCatalogApi(9)
      expect(api.delete).toHaveBeenCalledWith('/vendor/9', expect.any(Object))
    })
  })
})
