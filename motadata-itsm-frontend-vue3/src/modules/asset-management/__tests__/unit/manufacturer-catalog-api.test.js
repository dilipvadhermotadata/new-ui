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

vi.mock('@/data/manufacturer-catalog', () => ({
  transformManufacturerCatalog: vi.fn((d) => ({ ...d, transformed: true })),
  transformManufacturerCatalogForServer: vi.fn((d) => ({ ...d, server: true })),
}))

// manufacturer-catalog-api.js uses 'import api from @/api' → use @api mock
import api from '@api'
import {
  getManufacturerCatalogsApi,
  createManufacturerCatalogApi,
  updateManufacturerCatalogApi,
  deleteManufacturerCatalogApi,
} from '../../api/manufacturer-catalog-api'

describe('manufacturer-catalog-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getManufacturerCatalogsApi', () => {
    it('posts to /manufacturer/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getManufacturerCatalogsApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/manufacturer/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('returns items mapped through transformManufacturerCatalog', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
      const result = await getManufacturerCatalogsApi({}, 10, 0)
      expect(result.items).toHaveLength(2)
      result.items.forEach((item) => expect(item.transformed).toBe(true))
    })

    it('builds qualDetails when filter has displayName', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getManufacturerCatalogsApi({ displayName: 'Dell' }, 10, 0)
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[1]).toHaveProperty('qualDetails')
    })

    it('does not build qualDetails when filter is empty', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getManufacturerCatalogsApi({}, 10, 0)
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[1].qualDetails).toBeUndefined()
    })

    it('uses defaults when limit/offset not provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getManufacturerCatalogsApi({})
      expect(api.post).toHaveBeenCalledWith(
        '/manufacturer/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0, size: 1000 }) })
      )
    })

    it('passes additionalParams to query params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getManufacturerCatalogsApi({}, 10, 0, { sort_by: 'displayName' })
      expect(api.post).toHaveBeenCalledWith(
        '/manufacturer/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ sort_by: 'displayName' }),
        })
      )
    })
  })

  describe('createManufacturerCatalogApi', () => {
    it('posts to /manufacturer', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createManufacturerCatalogApi({ displayName: 'Dell' })
      expect(api.post).toHaveBeenCalledWith('/manufacturer', expect.any(Object), expect.any(Object))
    })

    it('returns transformed result', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createManufacturerCatalogApi({ displayName: 'Dell' })
      expect(result.transformed).toBe(true)
    })
  })

  describe('updateManufacturerCatalogApi', () => {
    it('patches to /manufacturer/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 5 })
      await updateManufacturerCatalogApi({ id: 5, displayName: 'HP' })
      expect(api.patch).toHaveBeenCalledWith(
        '/manufacturer/5',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns transformed result', async () => {
      api.patch.mockResolvedValueOnce({ id: 5 })
      const result = await updateManufacturerCatalogApi({ id: 5 })
      expect(result.transformed).toBe(true)
    })
  })

  describe('deleteManufacturerCatalogApi', () => {
    it('deletes to /manufacturer/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteManufacturerCatalogApi(9)
      expect(api.delete).toHaveBeenCalledWith('/manufacturer/9', expect.any(Object))
    })
  })
})
