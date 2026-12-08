import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((f, op, v) => ({ field: f, op, value: v })),
  transformAvailableQualification: vi.fn((d) => d),
}))
vi.mock('@/data/baseline', () => ({
  transformBaseline: vi.fn((d) => ({ id: d.id, name: d.name, status: d.status })),
  transformBaselineForServer: vi.fn((d) => ({ ...d })),
  transformScheduleForServer: vi.fn((d) => ({ ...d })),
  transformSchedule: vi.fn((d) => ({ ...d })),
  transformAvailableColumn: vi.fn((d) => d),
}))
vi.mock('@data/asset', () => ({
  transformAssetForList: vi.fn((d) => ({ id: d.id })),
}))
vi.mock('../../api/config', () => ({
  default: { translationKey: 'asset-management-module' },
}))

import Api from '@api'
import {
  getManageBaselineApi,
  createManageBaselineApi,
  getBaselineApi,
  updateManageBaselineApi,
  deleteManageBaselineApi,
  getSupportedDataApi,
  getSupportedQualApi,
  runAutoAssignmentProcessApi,
} from '../../api/manage-baseline-api'

describe('Manage Baseline Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  describe('List flow', () => {
    it('fetches baselines with default filters', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, name: 'Baseline 1', status: 'draft' }],
        totalCount: 1,
      })
      const result = await getManageBaselineApi({}, null, 10, 0)
      expect(Api.post).toHaveBeenCalledWith('/baseline/search/byqual', expect.any(Object), expect.any(Object))
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('filters baselines by status', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getManageBaselineApi({ status: 'published' }, null, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/baseline/search/byqual',
        expect.objectContaining({ qualDetails: expect.any(Object) }),
        expect.any(Object)
      )
    })

    it('passes sort column when provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getManageBaselineApi({}, null, 10, 0, 'name')
      expect(Api.post).toHaveBeenCalledWith(
        '/baseline/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ sort_by: 'name' }) })
      )
    })
  })

  describe('Create flow', () => {
    it('creates a new baseline in draft status', async () => {
      Api.post.mockResolvedValueOnce({ id: 2, name: 'New Baseline', status: 'draft' })
      const result = await createManageBaselineApi({ name: 'New Baseline' })
      expect(Api.post).toHaveBeenCalledWith('/baseline', expect.any(Object), expect.any(Object))
      expect(result).toHaveProperty('id', 2)
      expect(result).toHaveProperty('status', 'draft')
    })
  })

  describe('View flow', () => {
    it('fetches a single baseline by id', async () => {
      Api.get.mockResolvedValueOnce({ id: 3, name: 'Baseline 3', status: 'published' })
      const result = await getBaselineApi(3)
      expect(Api.get).toHaveBeenCalledWith('/baseline/3')
      expect(result).toHaveProperty('id', 3)
    })
  })

  describe('Publish flow', () => {
    it('updates baseline status to published', async () => {
      Api.patch.mockResolvedValueOnce({ id: 1, name: 'Baseline', status: 'published' })
      const result = await updateManageBaselineApi({ id: 1, status: 'published' })
      expect(Api.patch).toHaveBeenCalledWith('/baseline/1', expect.any(Object), expect.any(Object))
      expect(result).toHaveProperty('status', 'published')
    })
  })

  describe('Delete flow', () => {
    it('deletes a baseline', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteManageBaselineApi({ id: 5 })
      expect(Api.delete).toHaveBeenCalledWith('/baseline/5', expect.any(Object))
    })
  })

  describe('Support data flow', () => {
    it('fetches supported columns for baseline', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [{ key: 'cpuModel' }], totalCount: 1 })
      const result = await getSupportedDataApi()
      expect(Api.get).toHaveBeenCalledWith('/baseline/supportedData')
      expect(result).toHaveProperty('items')
    })

    it('fetches supported qualification fields', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const result = await getSupportedQualApi()
      expect(Api.get).toHaveBeenCalledWith('/baseline/supportedqual')
      expect(result).toHaveProperty('qualifications')
    })
  })

  describe('Auto assignment flow', () => {
    it('runs auto assignment for a baseline', async () => {
      Api.get.mockResolvedValueOnce({ success: true })
      await runAutoAssignmentProcessApi(7)
      expect(Api.get).toHaveBeenCalledWith('/baseline/autoassignment/7', expect.any(Object))
    })
  })
})
