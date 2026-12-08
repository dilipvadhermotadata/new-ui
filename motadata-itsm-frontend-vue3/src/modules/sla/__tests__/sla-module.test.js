import { describe, it, expect, vi, beforeEach } from 'vitest'

// --- hoisted mocks ---
const {
  mockApi,
  mockTransformSupportData,
  mockTransformSlaForServer,
  mockTransformSla,
  mockTransformSlaForList,
  mockTransformSLASettings,
  mockTransformSLASettingsForServer,
  mockBuildFlatQualificationStructure,
  mockBuildNameFilterQuery,
  mockBuildRelationalQualificationStructure,
} = vi.hoisted(() => ({
  mockApi: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
  mockTransformSupportData: vi.fn((d) => d),
  mockTransformSlaForServer: vi.fn((d) => d),
  mockTransformSla: vi.fn((d) => d),
  mockTransformSlaForList: vi.fn((d) => d),
  mockTransformSLASettings: vi.fn((d) => d),
  mockTransformSLASettingsForServer: vi.fn((d) => d),
  mockBuildFlatQualificationStructure: vi.fn((arr) => ({
    type: 'FlatQualificationRest',
    quals: arr,
  })),
  mockBuildNameFilterQuery: vi.fn((name) => ({
    type: 'nameFilter',
    name,
  })),
  mockBuildRelationalQualificationStructure: vi.fn((...args) => ({
    type: 'relational',
    args,
  })),
}))

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

vi.mock('@api', () => ({ default: mockApi }))
vi.mock('@data/workflow', () => ({
  transformSupportData: mockTransformSupportData,
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: mockBuildFlatQualificationStructure,
  buildNameFilterQuery: mockBuildNameFilterQuery,
  buildRelationalQualificationStructure: mockBuildRelationalQualificationStructure,
}))
vi.mock('@data/sla', () => ({
  transformSlaForServer: mockTransformSlaForServer,
  transformSla: mockTransformSla,
  transformSlaForList: mockTransformSlaForList,
  transformSLASettings: mockTransformSLASettings,
  transformSLASettingsForServer: mockTransformSLASettingsForServer,
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key, opts) => key,
  getRootPluaralTranslator: () => (key) => key,
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
  },
}))

import {
  getValidationRulesForResponseTime,
  getValidationRulesForEscalationTime,
  getValidationRulesForIntervalTime,
  getValidationRulesForLoggingRange,
  availableModules,
} from '../helpers/utils'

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

// ============================================================
// helpers/utils.js
// ============================================================
describe('sla helpers/utils', () => {
  // ────────────────────────────────────────────────
  // getValidationRulesForResponseTime
  // ────────────────────────────────────────────────
  describe('getValidationRulesForResponseTime', () => {
    it('returns correct rules for minutes', () => {
      expect(getValidationRulesForResponseTime('minutes')).toEqual({
        min_value: 5,
        max_value: 525600,
      })
    })

    it('returns correct rules for hours', () => {
      expect(getValidationRulesForResponseTime('hours')).toEqual({
        min_value: 1,
        max_value: 8760,
      })
    })

    it('returns correct rules for days', () => {
      expect(getValidationRulesForResponseTime('days')).toEqual({
        min_value: 1,
        max_value: 365,
      })
    })

    it('returns correct rules for months', () => {
      expect(getValidationRulesForResponseTime('months')).toEqual({
        min_value: 1,
        max_value: 12,
      })
    })

    it('returns empty object for unknown unit', () => {
      expect(getValidationRulesForResponseTime('seconds')).toEqual({})
    })

    it('returns empty object when no unit is provided', () => {
      expect(getValidationRulesForResponseTime(undefined)).toEqual({})
    })
  })

  // ────────────────────────────────────────────────
  // getValidationRulesForEscalationTime
  // ────────────────────────────────────────────────
  describe('getValidationRulesForEscalationTime', () => {
    it('returns correct rules for minutes', () => {
      expect(getValidationRulesForEscalationTime('minutes')).toEqual({
        min_value: 5,
        max_value: 43200,
      })
    })

    it('returns correct rules for hours', () => {
      expect(getValidationRulesForEscalationTime('hours')).toEqual({
        min_value: 1,
        max_value: 720,
      })
    })

    it('returns correct rules for days', () => {
      expect(getValidationRulesForEscalationTime('days')).toEqual({
        min_value: 1,
        max_value: 30,
      })
    })

    it('returns correct rules for percentage', () => {
      expect(getValidationRulesForEscalationTime('percentage')).toEqual({
        min_value: 1,
        max_value: 100,
      })
    })

    it('returns empty object for unknown unit', () => {
      expect(getValidationRulesForEscalationTime('weeks')).toEqual({})
    })

    it('returns empty object when no unit is provided', () => {
      expect(getValidationRulesForEscalationTime(undefined)).toEqual({})
    })
  })

  // ────────────────────────────────────────────────
  // getValidationRulesForIntervalTime
  // ────────────────────────────────────────────────
  describe('getValidationRulesForIntervalTime', () => {
    it('returns correct rules for minutes', () => {
      expect(getValidationRulesForIntervalTime('minutes')).toEqual({
        min_value: 10,
        max_value: 14400,
      })
    })

    it('returns correct rules for hours', () => {
      expect(getValidationRulesForIntervalTime('hours')).toEqual({
        min_value: 1,
        max_value: 240,
      })
    })

    it('returns correct rules for days', () => {
      expect(getValidationRulesForIntervalTime('days')).toEqual({
        min_value: 1,
        max_value: 10,
      })
    })

    it('returns empty object for unknown unit', () => {
      expect(getValidationRulesForIntervalTime('months')).toEqual({})
    })

    it('returns empty object when no unit is provided', () => {
      expect(getValidationRulesForIntervalTime(undefined)).toEqual({})
    })
  })

  // ────────────────────────────────────────────────
  // getValidationRulesForLoggingRange
  // ────────────────────────────────────────────────
  describe('getValidationRulesForLoggingRange', () => {
    it('returns correct rules for km', () => {
      expect(getValidationRulesForLoggingRange('km')).toEqual({
        min_value: 0.1,
        max_value: 100,
      })
    })

    it('returns correct rules for miles', () => {
      expect(getValidationRulesForLoggingRange('miles')).toEqual({
        min_value: 0.1,
        max_value: 100,
      })
    })

    it('returns empty object for unknown unit', () => {
      expect(getValidationRulesForLoggingRange('meters')).toEqual({})
    })

    it('returns empty object when no unit is provided', () => {
      expect(getValidationRulesForLoggingRange(undefined)).toEqual({})
    })
  })

  // ────────────────────────────────────────────────
  // availableModules
  // ────────────────────────────────────────────────
  describe('availableModules', () => {
    it('contains request, problem, change, and release', () => {
      expect(availableModules).toEqual(['request', 'problem', 'change', 'release'])
    })

    it('has exactly 4 modules', () => {
      expect(availableModules).toHaveLength(4)
    })
  })
})

// ============================================================
// sla-api.js
// ============================================================
describe('sla-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ────────────────────────────────────────────────
  // getSupportDataApi
  // ────────────────────────────────────────────────
  describe('getSupportDataApi', () => {
    it('calls api.get with model and id in URL', async () => {
      const mockData = { priorities: [1, 2] }
      mockApi.get.mockResolvedValue(mockData)

      const result = await getSupportDataApi('request', 5)

      expect(mockApi.get).toHaveBeenCalledWith('request/5/slapolicy/supportedData')
      expect(mockTransformSupportData).toHaveBeenCalledWith(mockData)
      expect(result).toEqual(mockData)
    })

    it('calls api.get without id when id is not provided', async () => {
      mockApi.get.mockResolvedValue({})

      await getSupportDataApi('problem')

      expect(mockApi.get).toHaveBeenCalledWith('problem/slapolicy/supportedData')
    })

    it('calls api.get without id when id is null', async () => {
      mockApi.get.mockResolvedValue({})

      await getSupportDataApi('change', null)

      expect(mockApi.get).toHaveBeenCalledWith('change/slapolicy/supportedData')
    })

    it('transforms response through transformSupportData', async () => {
      const rawData = { raw: true }
      const transformed = { transformed: true }
      mockApi.get.mockResolvedValue(rawData)
      mockTransformSupportData.mockReturnValue(transformed)

      const result = await getSupportDataApi('request', 1)

      expect(mockTransformSupportData).toHaveBeenCalledWith(rawData)
      expect(result).toEqual(transformed)
    })
  })

  // ────────────────────────────────────────────────
  // createSlaApi
  // ────────────────────────────────────────────────
  describe('createSlaApi', () => {
    it('posts to correct endpoint with parentId', async () => {
      const sla = { moduleName: 'request', parentId: 10, name: 'SLA 1' }
      mockApi.post.mockResolvedValue({ id: 1 })

      await createSlaApi(sla)

      expect(mockApi.post).toHaveBeenCalledWith(
        'request/10/slapolicy',
        expect.anything(),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('posts to correct endpoint without parentId', async () => {
      const sla = { moduleName: 'problem', name: 'SLA 2' }
      mockApi.post.mockResolvedValue({ id: 2 })

      await createSlaApi(sla)

      expect(mockApi.post).toHaveBeenCalledWith(
        'problem/slapolicy',
        expect.anything(),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms sla data with transformSlaForServer', async () => {
      const sla = { moduleName: 'request', name: 'SLA 3' }
      mockApi.post.mockResolvedValue({ id: 3 })

      await createSlaApi(sla)

      expect(mockTransformSlaForServer).toHaveBeenCalledWith(sla)
    })

    it('passes the transformed data to api.post', async () => {
      const sla = { moduleName: 'request', name: 'SLA 4' }
      const transformedData = { serverField: 'value' }
      mockTransformSlaForServer.mockReturnValue(transformedData)
      mockApi.post.mockResolvedValue({ id: 4 })

      await createSlaApi(sla)

      expect(mockApi.post).toHaveBeenCalledWith(
        'request/slapolicy',
        transformedData,
        expect.anything()
      )
    })
  })

  // ────────────────────────────────────────────────
  // getSlaApi
  // ────────────────────────────────────────────────
  describe('getSlaApi', () => {
    it('calls api.get with correct URL and transforms response', async () => {
      const mockData = { id: 1, name: 'SLA' }
      mockApi.get.mockResolvedValue(mockData)

      const result = await getSlaApi('request', 1)

      expect(mockApi.get).toHaveBeenCalledWith('request/slapolicy/1', {})
      expect(mockTransformSla).toHaveBeenCalledWith(mockData)
      expect(result).toEqual(mockData)
    })

    it('passes additional params to api.get', async () => {
      mockApi.get.mockResolvedValue({})

      await getSlaApi('problem', 5, { include: 'details' })

      expect(mockApi.get).toHaveBeenCalledWith('problem/slapolicy/5', {
        include: 'details',
      })
    })

    it('uses empty object as default params', async () => {
      mockApi.get.mockResolvedValue({})

      await getSlaApi('change', 3)

      expect(mockApi.get).toHaveBeenCalledWith('change/slapolicy/3', {})
    })
  })

  // ────────────────────────────────────────────────
  // getSlasApi
  // ────────────────────────────────────────────────
  describe('getSlasApi', () => {
    it('posts to correct endpoint with moduleName and parentId', async () => {
      mockApi.post.mockResolvedValue({
        objectList: [{ id: 1 }, { id: 2 }],
        totalCount: 2,
      })

      const qualificationFactors = {
        moduleName: 'request',
        parentId: 7,
      }
      const result = await getSlasApi(qualificationFactors, 10, 0)

      expect(mockApi.post).toHaveBeenCalledWith(
        'request/7/slapolicy/search/byqual',
        expect.objectContaining({ qualDetails: expect.anything() }),
        expect.objectContaining({
          params: { offset: 0, size: 10 },
          notify: false,
        })
      )
      expect(result.items).toHaveLength(2)
      expect(result.total).toBe(2)
    })

    it('posts to correct endpoint without parentId', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      const qualificationFactors = { moduleName: 'problem' }
      await getSlasApi(qualificationFactors, 20, 5)

      expect(mockApi.post).toHaveBeenCalledWith(
        'problem/slapolicy/search/byqual',
        expect.anything(),
        expect.objectContaining({
          params: { offset: 5, size: 20 },
        })
      )
    })

    it('uses default size of 1000 when limit is undefined', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getSlasApi({ moduleName: 'request' }, undefined, 0)

      expect(mockApi.post).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          params: { offset: 0, size: 1000 },
        })
      )
    })

    it('uses offset 0 when offset is not provided', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getSlasApi({ moduleName: 'request' }, 50)

      expect(mockApi.post).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          params: { offset: 0, size: 50 },
        })
      )
    })

    it('transforms each item in objectList with transformSlaForList', async () => {
      const items = [{ id: 1 }, { id: 2 }, { id: 3 }]
      mockApi.post.mockResolvedValue({
        objectList: items,
        totalCount: 3,
      })

      await getSlasApi({ moduleName: 'request' }, 10, 0)

      expect(mockTransformSlaForList).toHaveBeenCalledTimes(3)
      expect(mockTransformSlaForList).toHaveBeenCalledWith({ id: 1 }, 0, items)
      expect(mockTransformSlaForList).toHaveBeenCalledWith({ id: 2 }, 1, items)
      expect(mockTransformSlaForList).toHaveBeenCalledWith({ id: 3 }, 2, items)
    })

    it('handles null objectList gracefully', async () => {
      mockApi.post.mockResolvedValue({ objectList: null, totalCount: 0 })

      const result = await getSlasApi({ moduleName: 'request' }, 10, 0)

      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })

    it('builds name filter qualification when name is provided', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getSlasApi({ moduleName: 'request', name: 'test' }, 10, 0)

      expect(mockBuildNameFilterQuery).toHaveBeenCalledWith('test')
    })

    it('builds filterType qualification when filterType is provided', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getSlasApi({ moduleName: 'request', filterType: 'enabled' }, 10, 0)

      expect(mockBuildRelationalQualificationStructure).toHaveBeenCalledWith(
        'disabled',
        'equal',
        false,
        'boolean',
        'db'
      )
    })

    it('builds filterType qualification with true for non-enabled filterType', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getSlasApi({ moduleName: 'request', filterType: 'disabled' }, 10, 0)

      expect(mockBuildRelationalQualificationStructure).toHaveBeenCalledWith(
        'disabled',
        'equal',
        true,
        'boolean',
        'db'
      )
    })

    it('calls buildFlatQualificationStructure with collected quals', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getSlasApi({ moduleName: 'request', name: 'test', filterType: 'enabled' }, 10, 0)

      expect(mockBuildFlatQualificationStructure).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ type: 'nameFilter' }),
          expect.objectContaining({ type: 'relational' }),
        ])
      )
    })
  })

  // ────────────────────────────────────────────────
  // updateSlaApi
  // ────────────────────────────────────────────────
  describe('updateSlaApi', () => {
    it('patches to correct endpoint with transformed data', async () => {
      const data = { id: 5, name: 'Updated SLA' }
      mockApi.patch.mockResolvedValue({ id: 5 })

      await updateSlaApi('request', data)

      expect(mockApi.patch).toHaveBeenCalledWith(
        'request/slapolicy/5',
        expect.anything(),
        expect.objectContaining({ message: expect.any(String) })
      )
      expect(mockTransformSlaForServer).toHaveBeenCalledWith(data)
    })

    it('passes transformed data to api.patch', async () => {
      const data = { id: 10, name: 'SLA' }
      const transformedData = { serverField: 'transformed' }
      mockTransformSlaForServer.mockReturnValue(transformedData)
      mockApi.patch.mockResolvedValue({})

      await updateSlaApi('problem', data)

      expect(mockApi.patch).toHaveBeenCalledWith(
        'problem/slapolicy/10',
        transformedData,
        expect.anything()
      )
    })
  })

  // ────────────────────────────────────────────────
  // bulkUpdateSlaApi
  // ────────────────────────────────────────────────
  describe('bulkUpdateSlaApi', () => {
    it('patches to bulk update endpoint with payload of id-to-objOrder mapping', async () => {
      const items = [
        { id: 1, order: 0 },
        { id: 2, order: 1 },
        { id: 3, order: 2 },
      ]
      mockApi.patch.mockResolvedValue({})

      await bulkUpdateSlaApi('request', items)

      expect(mockApi.patch).toHaveBeenCalledWith(
        'request/slapolicy/bulk/update',
        {
          1: { objOrder: 0 },
          2: { objOrder: 1 },
          3: { objOrder: 2 },
        },
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('handles empty items array', async () => {
      mockApi.patch.mockResolvedValue({})

      await bulkUpdateSlaApi('request', [])

      expect(mockApi.patch).toHaveBeenCalledWith(
        'request/slapolicy/bulk/update',
        {},
        expect.anything()
      )
    })

    it('uses correct moduleName in URL', async () => {
      mockApi.patch.mockResolvedValue({})

      await bulkUpdateSlaApi('change', [{ id: 1, order: 0 }])

      expect(mockApi.patch).toHaveBeenCalledWith(
        'change/slapolicy/bulk/update',
        expect.anything(),
        expect.anything()
      )
    })
  })

  // ────────────────────────────────────────────────
  // toggleEnableApi
  // ────────────────────────────────────────────────
  describe('toggleEnableApi', () => {
    it('patches to correct endpoint and transforms response with transformSlaForList', async () => {
      const responseData = { id: 5, disabled: false }
      mockApi.patch.mockResolvedValue(responseData)

      const result = await toggleEnableApi('request', 5, { disabled: false })

      expect(mockApi.patch).toHaveBeenCalledWith(
        'request/slapolicy/5',
        { disabled: false },
        expect.objectContaining({ message: expect.any(String) })
      )
      expect(mockTransformSlaForList).toHaveBeenCalledWith(responseData)
      expect(result).toEqual(responseData)
    })

    it('uses correct moduleName and id in URL', async () => {
      mockApi.patch.mockResolvedValue({})

      await toggleEnableApi('problem', 42, { disabled: true })

      expect(mockApi.patch).toHaveBeenCalledWith(
        'problem/slapolicy/42',
        { disabled: true },
        expect.anything()
      )
    })
  })

  // ────────────────────────────────────────────────
  // deleteSlaApi
  // ────────────────────────────────────────────────
  describe('deleteSlaApi', () => {
    it('sends DELETE to correct endpoint', async () => {
      mockApi.delete.mockResolvedValue({})

      await deleteSlaApi('request', 5)

      expect(mockApi.delete).toHaveBeenCalledWith(
        'request/slapolicy/5',
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('uses correct moduleName and id in URL', async () => {
      mockApi.delete.mockResolvedValue({})

      await deleteSlaApi('change', 99)

      expect(mockApi.delete).toHaveBeenCalledWith('change/slapolicy/99', expect.anything())
    })
  })

  // ────────────────────────────────────────────────
  // getSLASettingApi
  // ────────────────────────────────────────────────
  describe('getSLASettingApi', () => {
    it('calls api.get on /slasetting and transforms response', async () => {
      const mockData = { setting: 'value' }
      mockApi.get.mockResolvedValue(mockData)

      const result = await getSLASettingApi()

      expect(mockApi.get).toHaveBeenCalledWith('/slasetting')
      expect(mockTransformSLASettings).toHaveBeenCalledWith(mockData)
      expect(result).toEqual(mockData)
    })

    it('returns transformed data from transformSLASettings', async () => {
      const rawData = { raw: true }
      const transformed = { transformed: true }
      mockApi.get.mockResolvedValue(rawData)
      mockTransformSLASettings.mockReturnValue(transformed)

      const result = await getSLASettingApi()

      expect(result).toEqual(transformed)
    })
  })

  // ────────────────────────────────────────────────
  // updateSLASettingApi
  // ────────────────────────────────────────────────
  describe('updateSLASettingApi', () => {
    it('patches to /slasetting with transformed data and transforms response', async () => {
      const data = { setting: 'new_value' }
      const serverData = { serverSetting: 'new_value' }
      const responseData = { updated: true }
      const finalData = { final: true }
      mockTransformSLASettingsForServer.mockReturnValue(serverData)
      mockApi.patch.mockResolvedValue(responseData)
      mockTransformSLASettings.mockReturnValue(finalData)

      const result = await updateSLASettingApi(data)

      expect(mockTransformSLASettingsForServer).toHaveBeenCalledWith(data)
      expect(mockApi.patch).toHaveBeenCalledWith(
        '/slasetting',
        serverData,
        expect.objectContaining({ message: expect.any(String) })
      )
      expect(mockTransformSLASettings).toHaveBeenCalledWith(responseData)
      expect(result).toEqual(finalData)
    })

    it('passes the response through transformSLASettings', async () => {
      const patchResponse = { raw: true }
      const transformed = { final: true }
      mockApi.patch.mockResolvedValue(patchResponse)
      mockTransformSLASettings.mockReturnValue(transformed)
      mockTransformSLASettingsForServer.mockReturnValue({})

      const result = await updateSLASettingApi({})

      expect(mockTransformSLASettings).toHaveBeenCalledWith(patchResponse)
      expect(result).toEqual(transformed)
    })
  })
})
