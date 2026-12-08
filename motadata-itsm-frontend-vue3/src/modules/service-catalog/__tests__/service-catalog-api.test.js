import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({ objectList: [], totalCount: 0 }),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
  getModuleTranslator: () => (k) => k,
  getModulePluaralTranslator: () => (k) => k,
}))

vi.mock('@/utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('@/data/service-catalog', () => ({
  transformServiceCatalogForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'serviceCatalog',
  })),
  transformServiceCatalog: vi.fn((d) => ({
    ...d,
    _transformed: 'serviceCatalog',
  })),
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({ quals })),
  buildNameFilterQuery: vi.fn((name) => ({ field: 'name', value: name })),
  buildRelationalQualificationStructure: vi.fn((field, operator, value, type, source) => ({
    field,
    operator,
    value,
    type,
    source,
  })),
}))

vi.mock('@/data/ticket', () => ({
  transformTicketForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'ticket',
  })),
  transformTicketForList: vi.fn((d) => ({
    ...d,
    _transformed: 'ticketList',
  })),
}))

vi.mock('@/data/form', () => ({
  transformControl: vi.fn((d) => ({ ...d, _transformed: 'control' })),
}))

import api from '@/api'
import { isLoggedIn } from '@/utils/auth'
import {
  createServiceCatalogApi,
  updateServiceCatalogApi,
  getServiceCatalogApi,
  getSystemFieldsApi,
  getServiceCatalogsApi,
  deleteServiceApi,
  cloneServiceApi,
  createServiceRequestApi,
} from '../service-catalog-api.js'

describe('service-catalog-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isLoggedIn.mockReturnValue(true)
  })

  // ── createServiceCatalogApi ──
  describe('createServiceCatalogApi', () => {
    it('calls POST /service_catalog with transformed data', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createServiceCatalogApi({ name: 'Service' })
      expect(api.post).toHaveBeenCalledWith(
        '/service_catalog',
        expect.objectContaining({ _forServer: 'serviceCatalog' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('serviceCatalog')
    })
  })

  // ── updateServiceCatalogApi ──
  describe('updateServiceCatalogApi', () => {
    it('calls PATCH /service_catalog/:id with transformed data', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateServiceCatalogApi({
        id: 1,
        name: 'Updated',
      })
      expect(api.patch).toHaveBeenCalledWith(
        '/service_catalog/1',
        expect.objectContaining({ _forServer: 'serviceCatalog' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('serviceCatalog')
    })
  })

  // ── getServiceCatalogApi ──
  describe('getServiceCatalogApi', () => {
    it('calls GET /service_catalog/:id when logged in (not public)', async () => {
      api.get.mockResolvedValueOnce({ id: 1 })
      const result = await getServiceCatalogApi(1)
      expect(api.get).toHaveBeenCalledWith('/service_catalog/1', {
        params: {},
      })
      expect(result._transformed).toBe('serviceCatalog')
    })

    it('uses /cportal prefix when isPublic is true and logged in', async () => {
      api.get.mockResolvedValueOnce({ id: 1 })
      await getServiceCatalogApi(1, {}, true)
      expect(api.get).toHaveBeenCalledWith('/cportal/service_catalog/1', {
        params: {},
      })
    })

    it('uses /public prefix when not logged in', async () => {
      isLoggedIn.mockReturnValue(false)
      api.get.mockResolvedValueOnce({ id: 1 })
      await getServiceCatalogApi(1)
      expect(api.get).toHaveBeenCalledWith('/public/service_catalog/1', {
        params: {},
      })
    })

    it('passes additional params', async () => {
      api.get.mockResolvedValueOnce({ id: 1 })
      await getServiceCatalogApi(1, { include: 'fields' })
      expect(api.get).toHaveBeenCalledWith('/service_catalog/1', {
        params: { include: 'fields' },
      })
    })
  })

  // ── getSystemFieldsApi ──
  describe('getSystemFieldsApi', () => {
    it('calls GET /supporteddata/systemfield/service_catalog and maps', async () => {
      api.get.mockResolvedValueOnce([{ id: 1, name: 'Field1' }])
      const result = await getSystemFieldsApi()
      expect(api.get).toHaveBeenCalledWith('/supporteddata/systemfield/service_catalog')
      expect(result).toHaveLength(1)
      expect(result[0]._transformed).toBe('control')
    })

    it('handles null response', async () => {
      api.get.mockResolvedValueOnce(null)
      const result = await getSystemFieldsApi()
      expect(result).toEqual([])
    })
  })

  // ── getServiceCatalogsApi ──
  describe('getServiceCatalogsApi', () => {
    it('calls POST /service_catalog/search/byqual with no filters', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getServiceCatalogsApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/service_catalog/search/byqual',
        { qualDetails: undefined },
        expect.objectContaining({
          params: { offset: 0, size: 10 },
          notify: false,
        })
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._transformed).toBe('serviceCatalog')
      expect(result.total).toBe(1)
    })

    it('builds qualifications when filter has categoryId', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getServiceCatalogsApi({ categoryId: 5 }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/service_catalog/search/byqual',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.any(Object)
      )
    })

    it('builds qualifications when filter has name', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getServiceCatalogsApi({ name: 'test' }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/service_catalog/search/byqual',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.any(Object)
      )
    })

    it('builds qualifications when filter has status', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getServiceCatalogsApi({ status: 'active' }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/service_catalog/search/byqual',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.any(Object)
      )
    })

    it('builds qualifications when filter has ids', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getServiceCatalogsApi({ ids: [1, 2] }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/service_catalog/search/byqual',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.any(Object)
      )
    })

    it('uses /cportal prefix when isPublic in filter', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getServiceCatalogsApi({ isPublic: true }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/cportal/service_catalog/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('uses /public prefix when not logged in', async () => {
      isLoggedIn.mockReturnValue(false)
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getServiceCatalogsApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/public/service_catalog/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getServiceCatalogsApi()
      expect(api.post).toHaveBeenCalledWith(
        '/service_catalog/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ size: 1000, offset: 0 }),
        })
      )
    })

    it('forwards sort_by param when provided in filters', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getServiceCatalogsApi({ sort_by: '-name' }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/service_catalog/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ sort_by: '-name' }),
        })
      )
    })

    it('omits sort_by param when filter has sort_by undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getServiceCatalogsApi({ sort_by: undefined }, 10, 0)
      const callParams = api.post.mock.calls[0][2].params
      expect(callParams).not.toHaveProperty('sort_by')
    })

    it('omits sort_by param when not in filters', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getServiceCatalogsApi({}, 10, 0)
      const callParams = api.post.mock.calls[0][2].params
      expect(callParams).not.toHaveProperty('sort_by')
    })
  })

  // ── deleteServiceApi ──
  describe('deleteServiceApi', () => {
    it('calls DELETE service_catalog/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteServiceApi(5)
      expect(api.delete).toHaveBeenCalledWith('service_catalog/5', expect.any(Object))
    })
  })

  // ── cloneServiceApi ──
  describe('cloneServiceApi', () => {
    it('calls POST /service_catalog/:id with empty body', async () => {
      api.post.mockResolvedValueOnce({ id: 2 })
      const result = await cloneServiceApi(1)
      expect(api.post).toHaveBeenCalledWith('/service_catalog/1', {}, expect.any(Object))
      expect(result._transformed).toBe('serviceCatalog')
    })
  })

  // ── createServiceRequestApi ──
  describe('createServiceRequestApi', () => {
    it('calls POST /service_catalog/:id/request when logged in', async () => {
      api.post.mockResolvedValueOnce({ id: 1, subject: 'SR' })
      const result = await createServiceRequestApi(5, { subject: 'SR' })
      expect(api.post).toHaveBeenCalledWith(
        '/service_catalog/5/request',
        expect.objectContaining({ _forServer: 'ticket' }),
        expect.objectContaining({
          message: expect.any(String),
        })
      )
      expect(result._transformed).toBe('ticketList')
    })

    it('uses /cportal prefix when isPublic and logged in', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createServiceRequestApi(5, { subject: 'SR' }, true)
      expect(api.post).toHaveBeenCalledWith(
        '/cportal/service_catalog/5/request',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('uses /public prefix when not logged in', async () => {
      isLoggedIn.mockReturnValue(false)
      api.post.mockResolvedValueOnce({ id: 1 })
      await createServiceRequestApi(5, { subject: 'SR' })
      expect(api.post).toHaveBeenCalledWith(
        '/public/service_catalog/5/request',
        expect.any(Object),
        {}
      )
    })
  })
})
