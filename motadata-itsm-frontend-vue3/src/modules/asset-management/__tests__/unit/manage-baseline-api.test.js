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

vi.mock('@/data/baseline', () => ({
  transformBaseline: vi.fn((d) => ({ ...d, transformed: true })),
  transformBaselineForServer: vi.fn((d) => ({ ...d, server: true })),
  transformScheduleForServer: vi.fn((d) => ({ ...d, scheduleServer: true })),
  transformSchedule: vi.fn((d) => ({ ...d, scheduleTransformed: true })),
  transformAvailableColumn: vi.fn((d) => ({ ...d, columnTransformed: true })),
}))

vi.mock('@data/asset', () => ({
  transformAssetForList: vi.fn((d) => ({ ...d, assetTransformed: true })),
}))

vi.mock('../../api/config', () => ({
  default: { translationKey: 'asset-management-module' },
}))

// manage-baseline-api.js uses 'import api from @/api' → use @api mock
import api from '@api'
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
} from '../../api/manage-baseline-api'

describe('manage-baseline-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getManageBaselineApi', () => {
    it('posts to /baseline/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getManageBaselineApi({}, null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/baseline/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('returns items mapped through transformBaseline', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
      const result = await getManageBaselineApi({}, null, 10, 0)
      expect(result.items).toHaveLength(2)
      result.items.forEach((item) => expect(item.transformed).toBe(true))
    })

    it('includes sort_by param when sortedColumn provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getManageBaselineApi({}, null, 10, 0, 'name:asc')
      expect(api.post).toHaveBeenCalledWith(
        '/baseline/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ sort_by: 'name:asc' }),
        })
      )
    })

    it('handles null objectList', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getManageBaselineApi({}, null, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('createManageBaselineApi', () => {
    it('posts to /baseline', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createManageBaselineApi({ name: 'Baseline1' })
      expect(api.post).toHaveBeenCalledWith('/baseline', expect.any(Object), expect.any(Object))
    })

    it('returns transformed result', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createManageBaselineApi({ name: 'Baseline1' })
      expect(result.transformed).toBe(true)
    })
  })

  describe('getBaselineApi', () => {
    it('gets /baseline/:id', async () => {
      api.get.mockResolvedValueOnce({ id: 2 })
      await getBaselineApi(2)
      expect(api.get).toHaveBeenCalledWith('/baseline/2')
    })

    it('returns transformed result', async () => {
      api.get.mockResolvedValueOnce({ id: 2 })
      const result = await getBaselineApi(2)
      expect(result.transformed).toBe(true)
    })
  })

  describe('updateManageBaselineApi', () => {
    it('patches to /baseline/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      await updateManageBaselineApi({ id: 3, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        '/baseline/3',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns transformed result', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      const result = await updateManageBaselineApi({ id: 3 })
      expect(result.transformed).toBe(true)
    })
  })

  describe('deleteManageBaselineApi', () => {
    it('deletes to /baseline/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteManageBaselineApi({ id: 4 })
      expect(api.delete).toHaveBeenCalledWith('/baseline/4', expect.any(Object))
    })
  })

  describe('runAutoAssignmentProcessApi', () => {
    it('gets /baseline/autoassignment/:id', async () => {
      api.get.mockResolvedValueOnce({})
      await runAutoAssignmentProcessApi(5)
      expect(api.get).toHaveBeenCalledWith(
        '/baseline/autoassignment/5',
        expect.any(Object)
      )
    })
  })

  describe('getScheduleApi', () => {
    it('gets /varinaceConfig', async () => {
      api.get.mockResolvedValueOnce({ interval: 24 })
      await getScheduleApi(1)
      expect(api.get).toHaveBeenCalledWith('/varinaceConfig')
    })

    it('returns transformed schedule', async () => {
      api.get.mockResolvedValueOnce({ interval: 24 })
      const result = await getScheduleApi(1)
      expect(result.scheduleTransformed).toBe(true)
    })
  })

  describe('createScheduleApi', () => {
    it('patches to /varinaceConfig', async () => {
      api.patch.mockResolvedValueOnce({ interval: 12 })
      await createScheduleApi({ interval: 12 })
      expect(api.patch).toHaveBeenCalledWith(
        '/varinaceConfig',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns transformed schedule', async () => {
      api.patch.mockResolvedValueOnce({ interval: 12 })
      const result = await createScheduleApi({ interval: 12 })
      expect(result.scheduleTransformed).toBe(true)
    })
  })

  describe('getSupportedDataApi', () => {
    it('gets /baseline/supportedData', async () => {
      api.get.mockResolvedValueOnce({ objectList: [{ name: 'col1' }], totalCount: 1 })
      const result = await getSupportedDataApi()
      expect(api.get).toHaveBeenCalledWith('/baseline/supportedData')
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('maps items through transformAvailableColumn', async () => {
      api.get.mockResolvedValueOnce({ objectList: [{ name: 'col1' }], totalCount: 1 })
      const result = await getSupportedDataApi()
      result.items.forEach((item) => expect(item.columnTransformed).toBe(true))
    })

    it('handles null objectList', async () => {
      api.get.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getSupportedDataApi()
      expect(result.items).toEqual([])
    })
  })

  describe('getSupportedQualApi', () => {
    it('gets /baseline/supportedqual', async () => {
      api.get.mockResolvedValueOnce({ objectList: [{ name: 'q1' }], totalCount: 1 })
      const result = await getSupportedQualApi()
      expect(api.get).toHaveBeenCalledWith('/baseline/supportedqual')
      expect(result).toHaveProperty('qualifications')
    })

    it('maps qualifications through transformAvailableQualification', async () => {
      api.get.mockResolvedValueOnce({ objectList: [{ name: 'q1' }], totalCount: 1 })
      const result = await getSupportedQualApi()
      expect(result.qualifications).toHaveLength(1)
    })
  })

  describe('bulkUpdateBaselineApi', () => {
    it('patches to /baseline/bulk/update with mapped payload', async () => {
      api.patch.mockResolvedValueOnce({})
      await bulkUpdateBaselineApi([
        { id: 1, order: 1 },
        { id: 2, order: 2 },
      ])
      expect(api.patch).toHaveBeenCalledWith(
        '/baseline/bulk/update',
        expect.objectContaining({ 1: { objOrder: 1 }, 2: { objOrder: 2 } }),
        expect.any(Object)
      )
    })
  })

  describe('searchExcludedAssetsForAutomationApi', () => {
    it('posts to /baseline/excludeasset/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await searchExcludedAssetsForAutomationApi({}, null, 1, null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/baseline/excludeasset/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('returns assets transformed by transformAssetForList', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await searchExcludedAssetsForAutomationApi({}, null, 1, null, 10, 0)
      result.items.forEach((item) => expect(item.assetTransformed).toBe(true))
    })
  })
})
