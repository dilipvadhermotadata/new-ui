import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

const mockTransformSupportData = vi.fn((d) => ({ ...d, supportData: true }))
const mockTransformScenario = vi.fn((d) => ({ ...d, transformed: true }))
const mockTransformScenarioForList = vi.fn((d) => ({ ...d, forList: true }))
const mockTransformScenarioForServer = vi.fn((d) => ({ ...d, forServer: true }))
const mockBuildFlatQualificationStructure = vi.fn((q) => ({ flat: q }))
const mockBuildNameFilterQuery = vi.fn((f) => ({ nameFilter: f }))

vi.mock('@/data/workflow', () => ({
  transformSupportData: (...args) => mockTransformSupportData(...args),
}))

vi.mock('@/data/scenario', () => ({
  transformScenario: (...args) => mockTransformScenario(...args),
  transformScenarioForList: (...args) => mockTransformScenarioForList(...args),
  transformScenarioForServer: (...args) => mockTransformScenarioForServer(...args),
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: (...args) => mockBuildFlatQualificationStructure(...args),
  buildNameFilterQuery: (...args) => mockBuildNameFilterQuery(...args),
}))

import api from '@/api'
import {
  getSupportDataApi,
  createScenarioApi,
  getScenarioApi,
  getScenariosApi,
  updateScenarioApi,
  toggleEnableApi,
  deleteScenarioApi,
  getScenariosForResourceApi,
  executeScenarioApi,
} from '../scenario-api'

describe('scenario-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── getSupportDataApi ──────────────────────────────────────
  describe('getSupportDataApi', () => {
    it('GETs <moduleName>/scenario/supportedData when no id', async () => {
      api.get.mockResolvedValueOnce({})
      await getSupportDataApi('request')
      expect(api.get).toHaveBeenCalledWith('request/scenario/supportedData')
    })

    it('GETs <moduleName>/<id>/scenario/supportedData when id provided', async () => {
      api.get.mockResolvedValueOnce({})
      await getSupportDataApi('request', 42)
      expect(api.get).toHaveBeenCalledWith('request/42/scenario/supportedData')
    })

    it('transforms response through transformSupportData', async () => {
      api.get.mockResolvedValueOnce({ qualifications: [] })
      const result = await getSupportDataApi('request')
      expect(mockTransformSupportData).toHaveBeenCalledTimes(1)
      expect(result.supportData).toBe(true)
    })
  })

  // ── createScenarioApi ──────────────────────────────────────
  describe('createScenarioApi', () => {
    it('POSTs to <moduleName>/scenario when no parentId', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createScenarioApi({ moduleName: 'request', name: 'New' })
      expect(api.post).toHaveBeenCalledWith(
        'request/scenario',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('POSTs to <moduleName>/<parentId>/scenario when parentId present', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createScenarioApi({ moduleName: 'request', parentId: 10, name: 'New' })
      expect(api.post).toHaveBeenCalledWith(
        'request/10/scenario',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms data through transformScenarioForServer', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createScenarioApi({ moduleName: 'request', name: 'New' })
      expect(mockTransformScenarioForServer).toHaveBeenCalledWith(
        expect.objectContaining({ moduleName: 'request' })
      )
    })
  })

  // ── getScenarioApi ─────────────────────────────────────────
  describe('getScenarioApi', () => {
    it('GETs <moduleName>/scenario/<id>', async () => {
      api.get.mockResolvedValueOnce({ id: 5 })
      await getScenarioApi('request', 5)
      expect(api.get).toHaveBeenCalledWith('request/scenario/5')
    })

    it('transforms response through transformScenario', async () => {
      api.get.mockResolvedValueOnce({ id: 5 })
      const result = await getScenarioApi('request', 5)
      expect(mockTransformScenario).toHaveBeenCalledTimes(1)
      expect(result.transformed).toBe(true)
    })
  })

  // ── getScenariosApi ────────────────────────────────────────
  describe('getScenariosApi', () => {
    it('POSTs to <moduleName>/scenario/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getScenariosApi({ moduleName: 'request' }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'request/scenario/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('includes parentId in URL when provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getScenariosApi({ moduleName: 'request', parentId: 5 }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'request/5/scenario/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('passes offset and size as query params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getScenariosApi({ moduleName: 'request' }, 25, 50)
      const callArgs = api.post.mock.calls[0][2]
      expect(callArgs.params).toEqual({ offset: 50, size: 25 })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getScenariosApi({ moduleName: 'request' })
      const callArgs = api.post.mock.calls[0][2]
      expect(callArgs.params).toEqual({ offset: 0, size: 1000 })
    })

    it('sets qualDetails when filter is provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getScenariosApi({ moduleName: 'request', filter: 'test' }, 10, 0)
      const body = api.post.mock.calls[0][1]
      expect(body.qualDetails).toBeDefined()
    })

    it('leaves qualDetails undefined when no filter', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getScenariosApi({ moduleName: 'request' }, 10, 0)
      const body = api.post.mock.calls[0][1]
      expect(body.qualDetails).toBeUndefined()
    })

    it('returns items mapped through transformScenarioForList', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
      const result = await getScenariosApi({ moduleName: 'request' }, 10, 0)
      expect(mockTransformScenarioForList).toHaveBeenCalledTimes(2)
      expect(result.items).toHaveLength(2)
    })

    it('returns total from totalCount', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 7 })
      const result = await getScenariosApi({ moduleName: 'request' }, 10, 0)
      expect(result.total).toBe(7)
    })

    it('handles missing objectList gracefully', async () => {
      api.post.mockResolvedValueOnce({ objectList: undefined, totalCount: 0 })
      const result = await getScenariosApi({ moduleName: 'request' }, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  // ── updateScenarioApi ──────────────────────────────────────
  describe('updateScenarioApi', () => {
    it('PATCHes <moduleName>/scenario/<id>', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      await updateScenarioApi('request', { id: 3, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        'request/scenario/3',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms data through transformScenarioForServer', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      await updateScenarioApi('request', { id: 3, name: 'Updated' })
      expect(mockTransformScenarioForServer).toHaveBeenCalledWith({ id: 3, name: 'Updated' })
    })
  })

  // ── toggleEnableApi ────────────────────────────────────────
  describe('toggleEnableApi', () => {
    it('PATCHes <moduleName>/scenario/<id> with raw data', async () => {
      api.patch.mockResolvedValueOnce({ id: 2 })
      await toggleEnableApi('request', 2, { disabled: true })
      expect(api.patch).toHaveBeenCalledWith(
        'request/scenario/2',
        { disabled: true },
        expect.any(Object)
      )
    })

    it('transforms response through transformScenarioForList', async () => {
      api.patch.mockResolvedValueOnce({ id: 2 })
      const result = await toggleEnableApi('request', 2, { disabled: false })
      expect(mockTransformScenarioForList).toHaveBeenCalledTimes(1)
      expect(result.forList).toBe(true)
    })
  })

  // ── deleteScenarioApi ──────────────────────────────────────
  describe('deleteScenarioApi', () => {
    it('DELETEs <moduleName>/scenario/<id>', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteScenarioApi('request', 9)
      expect(api.delete).toHaveBeenCalledWith('request/scenario/9', expect.any(Object))
    })
  })

  // ── getScenariosForResourceApi ─────────────────────────────
  describe('getScenariosForResourceApi', () => {
    it('GETs <moduleName>/<id>/scenario', async () => {
      api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getScenariosForResourceApi('request', 5, 10, 0)
      expect(api.get).toHaveBeenCalledWith('request/5/scenario', expect.any(Object))
    })

    it('passes offset and size as params', async () => {
      api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getScenariosForResourceApi('request', 5, 20, 40)
      const callArgs = api.get.mock.calls[0][1]
      expect(callArgs.params).toEqual({ offset: 40, size: 20 })
    })

    it('returns items mapped through transformScenarioForList', async () => {
      api.get.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getScenariosForResourceApi('request', 5, 10, 0)
      expect(mockTransformScenarioForList).toHaveBeenCalledTimes(1)
      expect(result.items).toHaveLength(1)
    })
  })

  // ── executeScenarioApi ─────────────────────────────────────
  describe('executeScenarioApi', () => {
    it('POSTs to /scenario/execute with scenarioId and objectId', async () => {
      api.post.mockResolvedValueOnce({})
      await executeScenarioApi(10, 99)
      expect(api.post).toHaveBeenCalledWith(
        '/scenario/execute',
        { objectId: 99, scenarioId: 10 },
        expect.any(Object)
      )
    })
  })
})
