import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, value, type, source) => ({
    field,
    op,
    value,
    type,
    source,
  })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
  transformAvailableQualification: vi.fn((d) => ({ ...d, _qual: true })),
}))
vi.mock('@/data/baseline', () => ({
  transformBaseline: vi.fn((d) => ({ ...d, _baseline: true })),
  transformBaselineForServer: vi.fn((d) => ({ ...d, _baselineServer: true })),
  transformSchedule: vi.fn((d) => ({ ...d, _schedule: true })),
  transformScheduleForServer: vi.fn((d) => ({ ...d, _scheduleServer: true })),
  transformAvailableColumn: vi.fn((d) => ({ ...d, _column: true })),
}))
vi.mock('@data/asset', () => ({
  transformAssetForList: vi.fn((d) => ({ ...d, _asset: true })),
}))

import api from '@api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
  transformAvailableQualification,
} from '@/data/qualification'
import { transformBaseline, transformAvailableColumn } from '@/data/baseline'
import { transformAssetForList } from '@data/asset'
import {
  getManageBaselineApi,
  createManageBaselineApi,
  getBaselineApi,
  updateManageBaselineApi,
  deleteManageBaselineApi,
  runAutoAssignmentProcessApi,
  getScheduleApi,
  createScheduleApi,
  getSupportedDataApi,
  getSupportedQualApi,
  bulkUpdateBaselineApi,
  searchExcludedAssetsForAutomationApi,
} from '../manage-baseline-api'

describe('manage-baseline-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getManageBaselineApi', () => {
    it('posts to the baseline search url', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getManageBaselineApi({}, {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/baseline/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('leaves qualDetails undefined when there is nothing to qualify', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getManageBaselineApi({}, {}, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: undefined })
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
    })

    it('tolerates an undefined search criteria', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getManageBaselineApi({}, undefined, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: undefined })
    })

    it('builds an equal qualification for a truthy status filter', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getManageBaselineApi({ status: 'ACTIVE' }, {}, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'status',
        'equal',
        'ACTIVE',
        'enum',
        'db'
      )
    })

    it('ignores a status key holding a falsy value', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getManageBaselineApi({ status: '' }, {}, 10, 0)
      expect(buildRelationalQualificationStructure).not.toHaveBeenCalled()
      expect(api.post.mock.calls[0][1].qualDetails).toBeUndefined()
    })

    it('appends the status qualification after the search criteria quals', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getManageBaselineApi({ status: 'ACTIVE' }, { quals: [{ a: 1 }] }, 10, 0)
      const quals = buildFlatQualificationStructure.mock.calls[0][0]
      expect(quals).toHaveLength(2)
      expect(quals[0]).toEqual({ a: 1 })
      expect(quals[1].field).toBe('status')
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getManageBaselineApi({}, {}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getManageBaselineApi({}, {}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('adds sort_by only when a sorted column is given', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getManageBaselineApi({}, {}, 10, 0, 'name')
      expect(api.post.mock.calls[0][2].params.sort_by).toBe('name')
    })

    it('omits sort_by when no sorted column is given', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getManageBaselineApi({}, {}, 10, 0)
      expect(api.post.mock.calls[0][2].params).not.toHaveProperty('sort_by')
    })

    it('maps items through the baseline transform and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 2 })
      const result = await getManageBaselineApi({}, {}, 10, 0)
      expect(result).toEqual({ items: [{ id: 1, _baseline: true }], total: 2 })
      expect(transformBaseline).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getManageBaselineApi({}, {}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getManageBaselineApi({}, {}, 10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('createManageBaselineApi', () => {
    it('posts the server payload with the created message key', async () => {
      api.post.mockResolvedValue({})
      await createManageBaselineApi({ name: 'base' })
      expect(api.post).toHaveBeenCalledWith(
        '/baseline',
        { name: 'base', _baselineServer: true },
        { message: 'created_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 3 })
      await expect(createManageBaselineApi({})).resolves.toEqual({
        id: 3,
        _baseline: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(createManageBaselineApi({})).rejects.toThrow('create failed')
    })
  })

  describe('getBaselineApi', () => {
    it('gets a single baseline by id', async () => {
      api.get.mockResolvedValue({})
      await getBaselineApi(4)
      expect(api.get).toHaveBeenCalledWith('/baseline/4')
    })

    it('transforms the response', async () => {
      api.get.mockResolvedValue({ id: 4 })
      await expect(getBaselineApi(4)).resolves.toEqual({ id: 4, _baseline: true })
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('not found'))
      await expect(getBaselineApi(4)).rejects.toThrow('not found')
    })
  })

  describe('updateManageBaselineApi', () => {
    it('patches by id with the server payload', async () => {
      api.patch.mockResolvedValue({})
      await updateManageBaselineApi({ id: 5, name: 'base' })
      expect(api.patch).toHaveBeenCalledWith(
        '/baseline/5',
        { id: 5, name: 'base', _baselineServer: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 5 })
      await expect(updateManageBaselineApi({ id: 5 })).resolves.toEqual({
        id: 5,
        _baseline: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateManageBaselineApi({ id: 5 })).rejects.toThrow('update failed')
    })
  })

  describe('deleteManageBaselineApi', () => {
    it('takes an object and deletes by its id', async () => {
      api.delete.mockResolvedValue({})
      await deleteManageBaselineApi({ id: 7 })
      expect(api.delete).toHaveBeenCalledWith('/baseline/7', {
        message: 'deleted_successfully',
      })
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('delete failed'))
      await expect(deleteManageBaselineApi({ id: 7 })).rejects.toThrow('delete failed')
    })
  })

  describe('runAutoAssignmentProcessApi', () => {
    it('gets the auto assignment url with an initiated message key', async () => {
      api.get.mockResolvedValue({})
      await runAutoAssignmentProcessApi(8)
      expect(api.get).toHaveBeenCalledWith('/baseline/autoassignment/8', {
        message: 'initiated_successfully',
      })
    })

    it('returns the raw response without transforming it', async () => {
      api.get.mockResolvedValue({ started: true })
      await expect(runAutoAssignmentProcessApi(8)).resolves.toEqual({ started: true })
      expect(transformBaseline).not.toHaveBeenCalled()
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('run failed'))
      await expect(runAutoAssignmentProcessApi(8)).rejects.toThrow('run failed')
    })
  })

  describe('getScheduleApi', () => {
    it('gets the variance config url, ignoring its id argument', async () => {
      api.get.mockResolvedValue({})
      await getScheduleApi(99)
      expect(api.get).toHaveBeenCalledWith('/varinaceConfig')
    })

    it('transforms the response with the schedule transform', async () => {
      api.get.mockResolvedValue({ cron: 'x' })
      await expect(getScheduleApi()).resolves.toEqual({ cron: 'x', _schedule: true })
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('fetch failed'))
      await expect(getScheduleApi()).rejects.toThrow('fetch failed')
    })
  })

  describe('createScheduleApi', () => {
    it('patches the variance config with the server payload', async () => {
      api.patch.mockResolvedValue({})
      await createScheduleApi({ cron: 'x' })
      expect(api.patch).toHaveBeenCalledWith(
        '/varinaceConfig',
        { cron: 'x', _scheduleServer: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ cron: 'x' })
      await expect(createScheduleApi({})).resolves.toEqual({ cron: 'x', _schedule: true })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('save failed'))
      await expect(createScheduleApi({})).rejects.toThrow('save failed')
    })
  })

  describe('getSupportedDataApi', () => {
    it('gets the supported data url', async () => {
      api.get.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSupportedDataApi()
      expect(api.get).toHaveBeenCalledWith('/baseline/supportedData')
    })

    it('maps the list through the available column transform', async () => {
      api.get.mockResolvedValue({ objectList: [{ key: 'name' }], totalCount: 1 })
      const result = await getSupportedDataApi()
      expect(result).toEqual({ items: [{ key: 'name', _column: true }], total: 1 })
      expect(transformAvailableColumn).toHaveBeenCalledWith({ key: 'name' }, 0, [{ key: 'name' }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.get.mockResolvedValue({})
      const result = await getSupportedDataApi()
      expect(result).toEqual({ items: [], total: undefined })
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('fetch failed'))
      await expect(getSupportedDataApi()).rejects.toThrow('fetch failed')
    })
  })

  describe('getSupportedQualApi', () => {
    it('gets the supported qual url', async () => {
      api.get.mockResolvedValue({ objectList: [] })
      await getSupportedQualApi()
      expect(api.get).toHaveBeenCalledWith('/baseline/supportedqual')
    })

    it('maps the list under a qualifications key with no total', async () => {
      api.get.mockResolvedValue({ objectList: [{ field: 'name' }] })
      const result = await getSupportedQualApi()
      expect(result).toEqual({ qualifications: [{ field: 'name', _qual: true }] })
      expect(result).not.toHaveProperty('total')
      expect(transformAvailableQualification).toHaveBeenCalledWith({ field: 'name' }, 0, [
        { field: 'name' },
      ])
    })

    it('returns an empty qualification list when objectList is missing', async () => {
      api.get.mockResolvedValue({})
      await expect(getSupportedQualApi()).resolves.toEqual({ qualifications: [] })
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('fetch failed'))
      await expect(getSupportedQualApi()).rejects.toThrow('fetch failed')
    })
  })

  describe('bulkUpdateBaselineApi', () => {
    it('patches an id-keyed map of objOrder taken from each item order', async () => {
      api.patch.mockResolvedValue({})
      await bulkUpdateBaselineApi([
        { id: 10, order: 1 },
        { id: 20, order: 2 },
      ])
      expect(api.patch).toHaveBeenCalledWith(
        '/baseline/bulk/update',
        { 10: { objOrder: 1 }, 20: { objOrder: 2 } },
        { message: 'saved_successfully' }
      )
    })

    it('sends an empty map for an empty list', async () => {
      api.patch.mockResolvedValue({})
      await bulkUpdateBaselineApi([])
      expect(api.patch.mock.calls[0][1]).toEqual({})
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('bulk update failed'))
      await expect(bulkUpdateBaselineApi([])).rejects.toThrow('bulk update failed')
    })
  })

  describe('searchExcludedAssetsForAutomationApi', () => {
    it('posts to the exclude asset search url', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchExcludedAssetsForAutomationApi({}, {}, 1, undefined, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/baseline/excludeasset/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('sends the asset type id in the body', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchExcludedAssetsForAutomationApi({}, {}, 42, undefined, 10, 0)
      expect(api.post.mock.calls[0][1].assetTypeId).toBe(42)
    })

    it('leaves both qualification keys undefined when nothing is given', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchExcludedAssetsForAutomationApi({}, {}, 1, undefined, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({
        qualDetails: undefined,
        excludeQualDetails: undefined,
        assetTypeId: 1,
      })
    })

    it('builds qualDetails from the search criteria quals and status filter', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchExcludedAssetsForAutomationApi(
        { status: 'ACTIVE' },
        { quals: [{ a: 1 }] },
        1,
        undefined,
        10,
        0
      )
      const quals = buildFlatQualificationStructure.mock.calls[0][0]
      expect(quals).toHaveLength(2)
      expect(quals[1].field).toBe('status')
    })

    it('passes the excluded search criteria straight through', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchExcludedAssetsForAutomationApi({}, {}, 1, { some: 'qual' }, 10, 0)
      expect(api.post.mock.calls[0][1].excludeQualDetails).toEqual({ some: 'qual' })
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchExcludedAssetsForAutomationApi({}, {}, 1, undefined, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchExcludedAssetsForAutomationApi({}, {}, 1, undefined, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps items through the asset list transform and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 2 })
      const result = await searchExcludedAssetsForAutomationApi({}, {}, 1, undefined, 10, 0)
      expect(result).toEqual({ items: [{ id: 1, _asset: true }], total: 2 })
      expect(transformAssetForList).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await searchExcludedAssetsForAutomationApi({}, {}, 1, undefined, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(
        searchExcludedAssetsForAutomationApi({}, {}, 1, undefined, 10, 0)
      ).rejects.toThrow('search failed')
    })
  })
})
