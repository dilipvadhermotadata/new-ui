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

vi.mock('@data/workflow', () => ({
  transformSupportData: vi.fn((d) => d),
}))

vi.mock('@data/software-normalization-rule', () => ({
  transformSoftwareNormalizationRule: vi.fn((d) => d),
  transformSoftwareNormalizationRuleForServer: vi.fn((d) => d),
  transformSchedule: vi.fn((d) => d),
  transformScheduleForServer: vi.fn((d) => d),
}))

import Api from '@api'
import {
  getSupportDataApi,
  getSoftwareNormalizationRulesApi,
  createSoftwareNormalizationRuleApi,
  updateSoftwareNormalizationRuleApi,
  deleteSoftwareNormalizationRuleApi,
  runNowApi,
  bulkUpdateSoftwareNormalizationRuleApi,
  getScheduleApi,
  updateScheduleApi,
  toggleScheduleApi,
} from '../../api/software-normalization-rule-api'

import api from '@api'

describe('software-normalization-rule API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getSupportDataApi', () => {
    it('GETs asset/softwareNormalization/supportedData with ruleType param', async () => {
      api.get.mockResolvedValueOnce({ qualifications: [] })
      await getSupportDataApi('product')
      expect(api.get).toHaveBeenCalledWith(
        'asset/softwareNormalization/supportedData',
        expect.objectContaining({ params: { ruleType: 'product' } })
      )
    })

    it('transforms with transformSupportData', async () => {
      const { transformSupportData } = await import('@data/workflow')
      api.get.mockResolvedValueOnce({ qualifications: [{ id: 1 }] })
      await getSupportDataApi('product')
      expect(transformSupportData).toHaveBeenCalledWith({ qualifications: [{ id: 1 }] })
    })
  })

  describe('getSoftwareNormalizationRulesApi', () => {
    it('posts to /asset/softwareNormalization/search/byqual and returns items/total', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 4 })
      const result = await getSoftwareNormalizationRulesApi({}, {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/softwareNormalization/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 4)
    })

    it('omits qualDetails when no filters or search criteria', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSoftwareNormalizationRulesApi({}, {}, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeUndefined()
    })

    it('includes qualDetails when name filter is provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSoftwareNormalizationRulesApi({ name: 'rule1' }, {}, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeDefined()
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSoftwareNormalizationRulesApi({}, {}, undefined, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.size).toBe(1000)
    })

    it('merges searchCriteria quals with filter quals', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const searchCriteria = { quals: [{ field: 'name', op: 'contains', value: 'test' }] }
      await getSoftwareNormalizationRulesApi({ name: 'filter' }, searchCriteria, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeDefined()
    })
  })

  describe('createSoftwareNormalizationRuleApi', () => {
    it('posts to /asset/softwareNormalization and transforms response', async () => {
      api.post.mockResolvedValueOnce({ id: 5 })
      const result = await createSoftwareNormalizationRuleApi({ name: 'New Rule' })
      expect(api.post).toHaveBeenCalledWith(
        '/asset/softwareNormalization',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 5)
    })
  })

  describe('updateSoftwareNormalizationRuleApi', () => {
    it('patches /asset/softwareNormalization/:id and transforms response', async () => {
      api.patch.mockResolvedValueOnce({ id: 7 })
      const result = await updateSoftwareNormalizationRuleApi({ id: 7, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/softwareNormalization/7',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 7)
    })
  })

  describe('deleteSoftwareNormalizationRuleApi', () => {
    it('calls DELETE /asset/softwareNormalization/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteSoftwareNormalizationRuleApi(9)
      expect(api.delete).toHaveBeenCalledWith(
        '/asset/softwareNormalization/9',
        expect.any(Object)
      )
    })
  })

  describe('runNowApi', () => {
    it('GETs /asset/softwareNormalization/runnow', async () => {
      api.get.mockResolvedValueOnce({})
      await runNowApi()
      expect(api.get).toHaveBeenCalledWith(
        '/asset/softwareNormalization/runnow',
        expect.any(Object)
      )
    })

    it('uses notify: true', async () => {
      api.get.mockResolvedValueOnce({})
      await runNowApi()
      const [, options] = api.get.mock.calls[0]
      expect(options.notify).toBe(true)
    })
  })

  describe('bulkUpdateSoftwareNormalizationRuleApi', () => {
    it('patches asset/softwareNormalization/bulk/update with payload mapped from items', async () => {
      api.patch.mockResolvedValueOnce({})
      const items = [
        { id: 1, order: 2 },
        { id: 2, order: 1 },
      ]
      await bulkUpdateSoftwareNormalizationRuleApi(items)
      expect(api.patch).toHaveBeenCalledWith(
        'asset/softwareNormalization/bulk/update',
        { 1: { objOrder: 2 }, 2: { objOrder: 1 } },
        expect.any(Object)
      )
    })

    it('handles empty array', async () => {
      api.patch.mockResolvedValueOnce({})
      await bulkUpdateSoftwareNormalizationRuleApi([])
      const [, body] = api.patch.mock.calls[0]
      expect(body).toEqual({})
    })
  })

  describe('getScheduleApi', () => {
    it('GETs /asset/softwareNormalization/schedule and transforms response', async () => {
      api.get.mockResolvedValueOnce({ interval: 'daily' })
      const result = await getScheduleApi()
      expect(api.get).toHaveBeenCalledWith('/asset/softwareNormalization/schedule')
      expect(result).toHaveProperty('interval', 'daily')
    })
  })

  describe('updateScheduleApi', () => {
    it('patches /asset/softwareNormalization/schedule and transforms response', async () => {
      api.patch.mockResolvedValueOnce({ interval: 'weekly' })
      const result = await updateScheduleApi({ interval: 'weekly' })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/softwareNormalization/schedule',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('interval', 'weekly')
    })
  })

  describe('toggleScheduleApi', () => {
    it('patches /asset/softwareNormalization/schedule with disabled=true when enabled=true', async () => {
      api.patch.mockResolvedValueOnce({ disabled: true })
      await toggleScheduleApi({ enabled: true })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/softwareNormalization/schedule',
        { disabled: false },
        expect.any(Object)
      )
    })

    it('patches with disabled=false when enabled=false', async () => {
      api.patch.mockResolvedValueOnce({ disabled: false })
      await toggleScheduleApi({ enabled: false })
      const [, body] = api.patch.mock.calls[0]
      expect(body.disabled).toBe(true)
    })
  })
})
