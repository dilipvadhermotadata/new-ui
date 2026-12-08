import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/data/manufacturer-catalog', () => ({
  transformManufacturerCatalog: vi.fn((d) => ({ ...d, _transformed: true })),
  transformManufacturerCatalogForServer: vi.fn((d) => ({ ...d, _server: true })),
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, val) => ({ field, op, val })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ type: 'flat', quals })),
}))

import api from '@api'
import {
  getManufacturerCatalogsApi,
  createManufacturerCatalogApi,
  updateManufacturerCatalogApi,
  deleteManufacturerCatalogApi,
} from '../manufacturer-catalog-api'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

describe('manufacturer-catalog-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getManufacturerCatalogsApi', () => {
    it('calls api.post with correct URL', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getManufacturerCatalogsApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/manufacturer/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
    })

    it('returns transformed items and total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 4 })
      const result = await getManufacturerCatalogsApi({}, 10, 0)
      expect(result.total).toBe(4)
      expect(result.items[0]._transformed).toBe(true)
    })

    it('uses default size 1000 when limit is undefined', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getManufacturerCatalogsApi({}, undefined, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/manufacturer/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })

    it('builds qualifications when displayName filter is provided', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getManufacturerCatalogsApi({ displayName: 'Dell' }, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeDefined()
    })

    it('builds qualifications when ids filter is provided', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getManufacturerCatalogsApi({ ids: [1, 2, 3] }, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeDefined()
    })

    it('leaves qualDetails undefined when no filters', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getManufacturerCatalogsApi({}, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeUndefined()
    })

    it('passes additionalParams to request', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getManufacturerCatalogsApi({}, 10, 0, { sort_by: 'name' })
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.sort_by).toBe('name')
    })

    it('handles empty objectList gracefully', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getManufacturerCatalogsApi({}, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('createManufacturerCatalogApi', () => {
    it('calls api.post with correct URL', async () => {
      api.post.mockResolvedValue({ id: 1 })
      await createManufacturerCatalogApi({ name: 'Dell' })
      expect(api.post).toHaveBeenCalledWith('/manufacturer', expect.any(Object), expect.any(Object))
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 1 })
      const result = await createManufacturerCatalogApi({ name: 'Dell' })
      expect(result._transformed).toBe(true)
    })
  })

  describe('updateManufacturerCatalogApi', () => {
    it('calls api.patch with correct URL including id', async () => {
      api.patch.mockResolvedValue({ id: 6 })
      await updateManufacturerCatalogApi({ id: 6, name: 'HP' })
      expect(api.patch).toHaveBeenCalledWith(
        '/manufacturer/6',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 6 })
      const result = await updateManufacturerCatalogApi({ id: 6 })
      expect(result._transformed).toBe(true)
    })
  })

  describe('deleteManufacturerCatalogApi', () => {
    it('calls api.delete with correct URL', async () => {
      api.delete.mockResolvedValue({})
      await deleteManufacturerCatalogApi(11)
      expect(api.delete).toHaveBeenCalledWith('/manufacturer/11', expect.any(Object))
    })
  })
})
