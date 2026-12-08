import { describe, it, expect, vi, beforeEach } from 'vitest'

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

const {
  mockTransformSlaForServer,
  mockTransformSla,
  mockTransformSlaForList,
  mockTransformSLASettings,
  mockTransformSLASettingsForServer,
  mockTransformSupportData,
} = vi.hoisted(() => ({
  mockTransformSlaForServer: vi.fn((d) => ({ ...d, forServer: true })),
  mockTransformSla: vi.fn((d) => ({ ...d, single: true })),
  mockTransformSlaForList: vi.fn((d) => ({ ...d, list: true })),
  mockTransformSLASettings: vi.fn((d) => ({ ...d, settings: true })),
  mockTransformSLASettingsForServer: vi.fn((d) => ({ ...d, settingsForServer: true })),
  mockTransformSupportData: vi.fn((d) => ({ ...d, support: true })),
}))

const { mockBuildFlat, mockBuildName, mockBuildRel } = vi.hoisted(() => ({
  mockBuildFlat: vi.fn((quals) => ({ flat: quals })),
  mockBuildName: vi.fn((name) => ({ nameQual: name })),
  mockBuildRel: vi.fn((field, op, value) => ({ relQual: { field, op, value } })),
}))

const { mockGetRootTranslator, mockGetRootPluaralTranslator } = vi.hoisted(() => ({
  mockGetRootTranslator: vi.fn(() => (key) => key),
  mockGetRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@api', () => ({ default: mockApi }))
vi.mock('@data/sla', () => ({
  transformSlaForServer: mockTransformSlaForServer,
  transformSla: mockTransformSla,
  transformSlaForList: mockTransformSlaForList,
  transformSLASettings: mockTransformSLASettings,
  transformSLASettingsForServer: mockTransformSLASettingsForServer,
}))
vi.mock('@data/workflow', () => ({
  transformSupportData: mockTransformSupportData,
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: mockBuildFlat,
  buildNameFilterQuery: mockBuildName,
  buildRelationalQualificationStructure: mockBuildRel,
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: mockGetRootTranslator,
  getRootPluaralTranslator: mockGetRootPluaralTranslator,
}))

import {
  getSupportDataApi,
  createSlaApi,
  getSlaApi,
  getSlasApi,
  updateSlaApi,
  bulkUpdateSlaApi,
  toggleEnableApi,
  deleteSlaApi,
  getSLASettingApi,
  updateSLASettingApi,
} from '../sla-api'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

describe('sla-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getSupportDataApi', () => {
    it('calls GET on {model}/{id}/slapolicy/supportedData', async () => {
      mockApi.get.mockResolvedValue({})
      await getSupportDataApi('request', 5)
      expect(mockApi.get).toHaveBeenCalledWith('request/5/slapolicy/supportedData')
      expect(mockTransformSupportData).toHaveBeenCalled()
    })

    it('omits id segment when id is missing', async () => {
      mockApi.get.mockResolvedValue({})
      await getSupportDataApi('request')
      expect(mockApi.get).toHaveBeenCalledWith('request/slapolicy/supportedData')
    })
  })

  describe('createSlaApi', () => {
    it('calls POST on {moduleName}/{parentId}/slapolicy with transformed payload', async () => {
      mockApi.post.mockResolvedValue({})
      await createSlaApi({ moduleName: 'request', parentId: 7, name: 'A' })
      expect(mockApi.post).toHaveBeenCalledWith(
        'request/7/slapolicy',
        expect.objectContaining({ forServer: true }),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('omits parentId segment when not provided', async () => {
      mockApi.post.mockResolvedValue({})
      await createSlaApi({ moduleName: 'request', name: 'A' })
      expect(mockApi.post.mock.calls[0][0]).toBe('request/slapolicy')
    })
  })

  describe('getSlaApi', () => {
    it('calls GET on {moduleName}/slapolicy/{id} with params and transforms', async () => {
      mockApi.get.mockResolvedValue({ id: 1 })
      await getSlaApi('request', 1, { foo: 'bar' })
      expect(mockApi.get).toHaveBeenCalledWith('request/slapolicy/1', { foo: 'bar' })
      expect(mockTransformSla).toHaveBeenCalledWith({ id: 1 })
    })
  })

  describe('getSlasApi', () => {
    it('builds qualifications with name filter and disabled flag', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getSlasApi(
        { moduleName: 'request', parentId: 3, name: 'foo', filterType: 'enabled' },
        25,
        0
      )
      expect(mockBuildName).toHaveBeenCalledWith('foo')
      expect(mockBuildRel).toHaveBeenCalledWith('disabled', 'equal', false, 'boolean', 'db')
      expect(mockBuildFlat).toHaveBeenCalled()
      expect(mockApi.post).toHaveBeenCalledWith(
        'request/3/slapolicy/search/byqual',
        expect.objectContaining({ qualDetails: expect.any(Object) }),
        { params: { offset: 0, size: 25 }, notify: false }
      )
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('disabled flag is true when filterType is "disabled"', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSlasApi({ moduleName: 'request', filterType: 'disabled' }, 10, 0)
      expect(mockBuildRel).toHaveBeenCalledWith('disabled', 'equal', true, 'boolean', 'db')
    })

    it('skips qualifications when no factors provided', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSlasApi({ moduleName: 'request' }, 10, 0)
      expect(mockBuildName).not.toHaveBeenCalled()
      expect(mockBuildRel).not.toHaveBeenCalled()
    })

    it('omits parentId segment when not provided', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSlasApi({ moduleName: 'request' }, 10, 0)
      expect(mockApi.post.mock.calls[0][0]).toBe('request/slapolicy/search/byqual')
    })

    it('uses default size 1000 when limit is undefined', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSlasApi({ moduleName: 'request' }, undefined, 0)
      expect(mockApi.post.mock.calls[0][2].params.size).toBe(1000)
    })

    it('handles missing objectList by returning empty items', async () => {
      mockApi.post.mockResolvedValue({ totalCount: 0 })
      const result = await getSlasApi({ moduleName: 'request' }, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('updateSlaApi', () => {
    it('calls PATCH on {moduleName}/slapolicy/{id} with transformed payload', async () => {
      mockApi.patch.mockResolvedValue({})
      await updateSlaApi('request', { id: 5, name: 'X' })
      expect(mockApi.patch).toHaveBeenCalledWith(
        'request/slapolicy/5',
        expect.objectContaining({ forServer: true }),
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('bulkUpdateSlaApi', () => {
    it('PATCHes /slapolicy/bulk/update with id->order map', async () => {
      mockApi.patch.mockResolvedValue({})
      await bulkUpdateSlaApi('request', [
        { id: 1, order: 10 },
        { id: 2, order: 20 },
      ])
      expect(mockApi.patch).toHaveBeenCalledWith(
        'request/slapolicy/bulk/update',
        { 1: { objOrder: 10 }, 2: { objOrder: 20 } },
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('toggleEnableApi', () => {
    it('PATCHes single SLA and returns list-transformed result', async () => {
      mockApi.patch.mockResolvedValue({ id: 5 })
      const result = await toggleEnableApi('request', 5, { disabled: false })
      expect(mockApi.patch).toHaveBeenCalledWith(
        'request/slapolicy/5',
        { disabled: false },
        expect.any(Object)
      )
      expect(mockTransformSlaForList).toHaveBeenCalledWith({ id: 5 })
      expect(result).toEqual({ id: 5, list: true })
    })
  })

  describe('deleteSlaApi', () => {
    it('DELETEs {moduleName}/slapolicy/{id} with success message', async () => {
      mockApi.delete.mockResolvedValue({})
      await deleteSlaApi('request', 9)
      expect(mockApi.delete).toHaveBeenCalledWith(
        'request/slapolicy/9',
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('getSLASettingApi', () => {
    it('GETs /slasetting and transforms result', async () => {
      mockApi.get.mockResolvedValue({ a: 1 })
      const r = await getSLASettingApi()
      expect(mockApi.get).toHaveBeenCalledWith('/slasetting')
      expect(mockTransformSLASettings).toHaveBeenCalledWith({ a: 1 })
      expect(r).toEqual({ a: 1, settings: true })
    })
  })

  describe('updateSLASettingApi', () => {
    it('PATCHes /slasetting with transformed payload and re-transforms response', async () => {
      mockApi.patch.mockResolvedValue({ saved: true })
      const r = await updateSLASettingApi({ key: 'v' })
      expect(mockTransformSLASettingsForServer).toHaveBeenCalledWith({ key: 'v' })
      expect(mockApi.patch).toHaveBeenCalledWith(
        '/slasetting',
        expect.objectContaining({ settingsForServer: true }),
        expect.objectContaining({ message: expect.any(String) })
      )
      expect(mockTransformSLASettings).toHaveBeenCalledWith({ saved: true })
      expect(r).toEqual({ saved: true, settings: true })
    })
  })
})
