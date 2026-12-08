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

vi.mock('@/data/vendor-catalog', () => ({
  transformVendorCatalog: vi.fn((d) => ({ ...d, transformed: true })),
  transformVendorCatalogForServer: vi.fn((d) => ({ ...d, server: true })),
}))

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
  isLoggedIn: vi.fn(() => true),
}))

// vendor-catalog-api.js uses 'import api from @/api' → use @api mock
import api from '@api'
import { isPortalLogin, isLoggedIn } from '@utils/auth'
import {
  getVendorCatalogsApi,
  createVendorCatalogApi,
  updateVendorCatalogApi,
  deleteVendorCatalogApi,
} from '../../api/vendor-catalog-api'

describe('vendor-catalog-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isLoggedIn.mockReturnValue(true)
    isPortalLogin.mockReturnValue(false)
  })

  describe('getVendorCatalogsApi', () => {
    it('posts to /vendor/search/byqual when logged in', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getVendorCatalogsApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/vendor/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('posts to /public/vendor/search/byqual when not logged in', async () => {
      isLoggedIn.mockReturnValue(false)
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getVendorCatalogsApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/public/vendor/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('posts to /cportal/vendor/search/byqual when portal login', async () => {
      isLoggedIn.mockReturnValue(true)
      isPortalLogin.mockReturnValue(true)
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getVendorCatalogsApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/cportal/vendor/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns items mapped through transformVendorCatalog', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
      const result = await getVendorCatalogsApi({}, 10, 0)
      expect(result.items).toHaveLength(2)
      result.items.forEach((item) => expect(item.transformed).toBe(true))
    })

    it('builds qualDetails when filter has displayName', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getVendorCatalogsApi({ displayName: 'Vendor A' }, 10, 0)
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[1]).toHaveProperty('qualDetails')
    })

    it('does not build qualDetails when filter is empty', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getVendorCatalogsApi({}, 10, 0)
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[1].qualDetails).toBeUndefined()
    })

    it('uses defaults when limit/offset not provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getVendorCatalogsApi({})
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0, size: 1000 }) })
      )
    })

    it('passes additionalParams to query params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getVendorCatalogsApi({}, 10, 0, { sort_by: 'displayName' })
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ sort_by: 'displayName' }),
        })
      )
    })
  })

  describe('createVendorCatalogApi', () => {
    it('posts to /vendor', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createVendorCatalogApi({ displayName: 'Vendor A' })
      expect(api.post).toHaveBeenCalledWith('/vendor', expect.any(Object), expect.any(Object))
    })

    it('returns transformed result', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createVendorCatalogApi({ displayName: 'Vendor A' })
      expect(result.transformed).toBe(true)
    })
  })

  describe('updateVendorCatalogApi', () => {
    it('patches to /vendor/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      await updateVendorCatalogApi({ id: 3, displayName: 'Updated Vendor' })
      expect(api.patch).toHaveBeenCalledWith('/vendor/3', expect.any(Object), expect.any(Object))
    })

    it('returns transformed result', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      const result = await updateVendorCatalogApi({ id: 3 })
      expect(result.transformed).toBe(true)
    })
  })

  describe('deleteVendorCatalogApi', () => {
    it('deletes to /vendor/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteVendorCatalogApi(11)
      expect(api.delete).toHaveBeenCalledWith('/vendor/11', expect.any(Object))
    })
  })
})
