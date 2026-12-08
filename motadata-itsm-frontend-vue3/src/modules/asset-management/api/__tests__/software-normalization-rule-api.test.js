import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/workflow', () => ({
  transformSupportData: vi.fn((d) => ({ ...d, _support: true })),
}))
vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, value, type, source) => ({
    field,
    op,
    value,
    type,
    source,
  })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
}))
vi.mock('@data/software-normalization-rule', () => ({
  transformSoftwareNormalizationRule: vi.fn((d) => ({ ...d, _rule: true })),
  transformSoftwareNormalizationRuleForServer: vi.fn((d) => ({ ...d, _ruleServer: true })),
  transformSchedule: vi.fn((d) => ({ ...d, _schedule: true })),
  transformScheduleForServer: vi.fn((d) => ({ ...d, _scheduleServer: true })),
}))

import api from '@api'
import { transformSupportData } from '@data/workflow'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import { transformSoftwareNormalizationRule } from '@data/software-normalization-rule'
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
} from '../software-normalization-rule-api'

describe('software-normalization-rule-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getSupportDataApi', () => {
    it('gets the supported data url with the rule type as a param', async () => {
      api.get.mockResolvedValue({})
      await getSupportDataApi('NORMALIZATION')
      expect(api.get).toHaveBeenCalledWith('asset/softwareNormalization/supportedData', {
        params: { ruleType: 'NORMALIZATION' },
      })
    })

    it('passes an undefined rule type through', async () => {
      api.get.mockResolvedValue({})
      await getSupportDataApi()
      expect(api.get.mock.calls[0][1].params).toEqual({ ruleType: undefined })
    })

    it('transforms the response', async () => {
      api.get.mockResolvedValue({ fields: [] })
      await expect(getSupportDataApi('X')).resolves.toEqual({ fields: [], _support: true })
      expect(transformSupportData).toHaveBeenCalledWith({ fields: [] })
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('fetch failed'))
      await expect(getSupportDataApi('X')).rejects.toThrow('fetch failed')
    })
  })

  describe('getSoftwareNormalizationRulesApi', () => {
    it('posts to the software normalization search url', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareNormalizationRulesApi({}, {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/softwareNormalization/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('leaves qualDetails undefined when there is nothing to qualify', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareNormalizationRulesApi({}, {}, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: undefined })
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
    })

    it('tolerates an undefined search criteria', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareNormalizationRulesApi({}, undefined, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: undefined })
    })

    it('uses the search criteria quals alone when no filters are set', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareNormalizationRulesApi({}, { quals: [{ a: 1 }] }, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([{ a: 1 }])
    })

    it('builds a contains qualification for name', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareNormalizationRulesApi({ name: 'rule' }, {}, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'name',
        'contains',
        'rule',
        'string',
        'db'
      )
    })

    it('builds a disabled-equals-false qualification for enabled', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareNormalizationRulesApi({ enabled: true }, {}, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'disabled',
        'equal',
        false,
        'boolean',
        'db'
      )
    })

    it('appends filter qualifications after the search criteria quals', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareNormalizationRulesApi({ name: 'a' }, { quals: [{ a: 1 }] }, 10, 0)
      const quals = buildFlatQualificationStructure.mock.calls[0][0]
      expect(quals).toHaveLength(2)
      expect(quals[0]).toEqual({ a: 1 })
      expect(quals[1].field).toBe('name')
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareNormalizationRulesApi({}, {}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareNormalizationRulesApi({}, {}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps items through the rule transform and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 2 })
      const result = await getSoftwareNormalizationRulesApi({}, {}, 10, 0)
      expect(result).toEqual({ items: [{ id: 1, _rule: true }], total: 2 })
      expect(transformSoftwareNormalizationRule).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getSoftwareNormalizationRulesApi({}, {}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getSoftwareNormalizationRulesApi({}, {}, 10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('createSoftwareNormalizationRuleApi', () => {
    it('posts the server payload with the added message key', async () => {
      api.post.mockResolvedValue({})
      await createSoftwareNormalizationRuleApi({ name: 'rule' })
      expect(api.post).toHaveBeenCalledWith(
        '/asset/softwareNormalization',
        { name: 'rule', _ruleServer: true },
        { message: 'added_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 3 })
      await expect(createSoftwareNormalizationRuleApi({})).resolves.toEqual({
        id: 3,
        _rule: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(createSoftwareNormalizationRuleApi({})).rejects.toThrow('create failed')
    })
  })

  describe('updateSoftwareNormalizationRuleApi', () => {
    it('patches by id with the server payload', async () => {
      api.patch.mockResolvedValue({})
      await updateSoftwareNormalizationRuleApi({ id: 5, name: 'rule' })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/softwareNormalization/5',
        { id: 5, name: 'rule', _ruleServer: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 5 })
      await expect(updateSoftwareNormalizationRuleApi({ id: 5 })).resolves.toEqual({
        id: 5,
        _rule: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateSoftwareNormalizationRuleApi({ id: 5 })).rejects.toThrow('update failed')
    })
  })

  describe('deleteSoftwareNormalizationRuleApi', () => {
    it('deletes by id with the deleted message key', async () => {
      api.delete.mockResolvedValue({})
      await deleteSoftwareNormalizationRuleApi(7)
      expect(api.delete).toHaveBeenCalledWith('/asset/softwareNormalization/7', {
        message: 'deleted_successfully',
      })
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('delete failed'))
      await expect(deleteSoftwareNormalizationRuleApi(7)).rejects.toThrow('delete failed')
    })
  })

  describe('runNowApi', () => {
    it('gets the runnow url with a run-now message and notifications on', async () => {
      api.get.mockResolvedValue({})
      await runNowApi()
      expect(api.get).toHaveBeenCalledWith('/asset/softwareNormalization/runnow', {
        message: 'run_now_started',
        notify: true,
      })
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('run failed'))
      await expect(runNowApi()).rejects.toThrow('run failed')
    })
  })

  describe('bulkUpdateSoftwareNormalizationRuleApi', () => {
    it('patches an id-keyed map of objOrder (url has no leading slash)', async () => {
      api.patch.mockResolvedValue({})
      await bulkUpdateSoftwareNormalizationRuleApi([
        { id: 10, order: 1 },
        { id: 20, order: 2 },
      ])
      expect(api.patch).toHaveBeenCalledWith(
        'asset/softwareNormalization/bulk/update',
        { 10: { objOrder: 1 }, 20: { objOrder: 2 } },
        { message: 'saved_successfully' }
      )
    })

    it('sends an empty map for an empty list', async () => {
      api.patch.mockResolvedValue({})
      await bulkUpdateSoftwareNormalizationRuleApi([])
      expect(api.patch.mock.calls[0][1]).toEqual({})
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('bulk update failed'))
      await expect(bulkUpdateSoftwareNormalizationRuleApi([])).rejects.toThrow('bulk update failed')
    })
  })

  describe('getScheduleApi', () => {
    it('gets the schedule url', async () => {
      api.get.mockResolvedValue({})
      await getScheduleApi()
      expect(api.get).toHaveBeenCalledWith('/asset/softwareNormalization/schedule')
    })

    it('transforms the response with the schedule transform', async () => {
      api.get.mockResolvedValue({ cron: '0 0 * * *' })
      await expect(getScheduleApi()).resolves.toEqual({
        cron: '0 0 * * *',
        _schedule: true,
      })
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('fetch failed'))
      await expect(getScheduleApi()).rejects.toThrow('fetch failed')
    })
  })

  describe('updateScheduleApi', () => {
    it('patches the schedule with the server payload', async () => {
      api.patch.mockResolvedValue({})
      await updateScheduleApi({ cron: '0 0 * * *' })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/softwareNormalization/schedule',
        { cron: '0 0 * * *', _scheduleServer: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ cron: 'x' })
      await expect(updateScheduleApi({})).resolves.toEqual({ cron: 'x', _schedule: true })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateScheduleApi({})).rejects.toThrow('update failed')
    })
  })

  describe('toggleScheduleApi', () => {
    it('sends disabled as the negation of enabled', async () => {
      api.patch.mockResolvedValue({})
      await toggleScheduleApi({ enabled: true })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/softwareNormalization/schedule',
        { disabled: false },
        { message: 'updated_successfully' }
      )
    })

    it('disables the schedule when enabled is false', async () => {
      api.patch.mockResolvedValue({})
      await toggleScheduleApi({ enabled: false })
      expect(api.patch.mock.calls[0][1]).toEqual({ disabled: true })
    })

    it('treats a missing enabled flag as disabled', async () => {
      api.patch.mockResolvedValue({})
      await toggleScheduleApi({})
      expect(api.patch.mock.calls[0][1]).toEqual({ disabled: true })
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ cron: 'x' })
      await expect(toggleScheduleApi({ enabled: true })).resolves.toEqual({
        cron: 'x',
        _schedule: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('toggle failed'))
      await expect(toggleScheduleApi({ enabled: true })).rejects.toThrow('toggle failed')
    })
  })
})
