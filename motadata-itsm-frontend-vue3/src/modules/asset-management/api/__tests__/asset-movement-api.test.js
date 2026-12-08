import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))
vi.mock('@data/asset-movement', () => ({
  transformAssetMovement: vi.fn((d) => ({ ...d, _transformed: true })),
  transformAsset: vi.fn((d) => ({ ...d, _asset: true })),
  transformAssetMovementForServer: vi.fn((d) => ({ ...d, _server: true })),
}))
vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, val) => ({ field, op, val })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ type: 'flat', quals })),
  transformBatchQualForServer: vi.fn((quals, op) => ({ type: 'batch', quals, op })),
}))

import api from '@api'
import { isPortalLogin } from '@utils/auth'
import {
  buildRelationalQualificationStructure,
  transformBatchQualForServer,
} from '@data/qualification'
import {
  getAssetMovementApi,
  getMovementApi,
  updateMovementApi,
  getAssetsApi,
  updateAssetsApi,
  createAssetMovementApi,
  getAssetMovementInDetailsApi,
} from '../asset-movement-api'

describe('asset-movement-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAssetMovementApi', () => {
    it('calls api.post with correct URL', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetMovementApi(null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'asset/movement/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
    })

    it('returns transformed items and total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAssetMovementApi(null, 10, 0)
      expect(result.total).toBe(1)
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._transformed).toBe(true)
    })

    it('uses default size of 1000 when limit is undefined', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetMovementApi(null, undefined, 0)
      expect(api.post).toHaveBeenCalledWith(
        'asset/movement/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })

    it('passes sortedColumn as sort_by param', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetMovementApi(null, 10, 0, 'createdTime')
      expect(api.post).toHaveBeenCalledWith(
        'asset/movement/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ sort_by: 'createdTime' }) })
      )
    })
  })

  describe('getMovementApi', () => {
    it('calls api.get with correct URL', async () => {
      api.get.mockResolvedValue({ id: 42 })
      await getMovementApi(42)
      expect(api.get).toHaveBeenCalledWith('/asset/movement/42')
    })

    it('gets /cportal/asset_movement/:id on the support portal', async () => {
      isPortalLogin.mockReturnValueOnce(true)
      await getMovementApi(42)
      expect(api.get).toHaveBeenCalledWith('/cportal/asset_movement/42')
    })

    it('transforms the response', async () => {
      api.get.mockResolvedValue({ id: 42 })
      const result = await getMovementApi(42)
      expect(result._transformed).toBe(true)
    })
  })

  describe('updateMovementApi', () => {
    it('calls api.patch with correct URL', async () => {
      api.patch.mockResolvedValue({ id: 5 })
      await updateMovementApi({ id: 5, status: 'done' })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/movement/5',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 5 })
      const result = await updateMovementApi({ id: 5 })
      expect(result._transformed).toBe(true)
    })
  })

  describe('getAssetsApi', () => {
    it('calls correct URL without approval', async () => {
      api.get.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetsApi(10, false)
      expect(api.get).toHaveBeenCalledWith('/asset/movement/10/assets')
    })

    it('calls myapproval URL when isApproval is true', async () => {
      api.get.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetsApi(10, true)
      expect(api.get).toHaveBeenCalledWith('/myapproval/asset/movement/10/assets')
    })

    it('gets the /cportal approval assets twin on the support portal', async () => {
      isPortalLogin.mockReturnValueOnce(true)
      await getAssetsApi(10, true)
      expect(api.get).toHaveBeenCalledWith('/cportal/myapproval/asset/movement/10/assets')
    })

    it('returns items and total', async () => {
      api.get.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 5 })
      const result = await getAssetsApi(10, false)
      expect(result.total).toBe(5)
      expect(result.items).toHaveLength(1)
    })
  })

  describe('updateAssetsApi', () => {
    it('calls api.patch with correct URL', async () => {
      api.patch.mockResolvedValue({ id: 1 })
      await updateAssetsApi(10, 20, { status: 'ok' })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/movement/10/asset/20',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  describe('createAssetMovementApi', () => {
    it('calls api.post with correct URL', async () => {
      api.post.mockResolvedValue({ id: 1 })
      await createAssetMovementApi({ name: 'move1' })
      expect(api.post).toHaveBeenCalledWith(
        '/asset/movement',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 1 })
      const result = await createAssetMovementApi({ name: 'move1' })
      expect(result._transformed).toBe(true)
    })
  })

  describe('getAssetMovementInDetailsApi', () => {
    it('calls api.post with correct URL using assetType', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetMovementInDetailsApi({}, null, 10, 0, 'hardware', null)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/movement/hardware/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
    })

    it('returns transformed items with statusId', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1, statusId: 99 }], totalCount: 1 })
      const result = await getAssetMovementInDetailsApi({}, null, 10, 0, 'software', null)
      expect(result.items[0].statusId).toBe(99)
      expect(result.items[0]._transformed).toBe(true)
    })
  })

  describe('getAssetMovementApi payload', () => {
    it('sends qualDetails only when qualifications are given and defaults offset to 0', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getAssetMovementApi({ quals: 1 }, 5)
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: { quals: 1 } })
      expect(api.post.mock.calls[0][2].params.offset).toBe(0)
      expect(result.items).toEqual([])
      await getAssetMovementApi(null, 5)
      expect(api.post.mock.calls[1][1]).toEqual({})
    })
  })

  describe('getAssetMovementInDetailsApi qualifications', () => {
    beforeEach(() => api.post.mockResolvedValue({ objectList: [], totalCount: 0 }))

    it('builds a qualification for every supported filter', async () => {
      await getAssetMovementInDetailsApi(
        {
          ids: [1],
          excludedIds: [2],
          assetCondition: ['new'],
          assetConditionExcluded: ['old'],
          fromLocation: [3],
          fromDepartment: [4],
          movementStatus: ['done'],
          assetVendor: [5],
        },
        { quals: [{ existing: true }] },
        10,
        0,
        'hardware'
      )
      const calls = buildRelationalQualificationStructure.mock.calls
      expect(calls).toEqual([
        ['id', 'in', [1], 'long', 'db'],
        ['id', 'not_in', [2], 'long', 'db'],
        ['assetCondition', 'in', ['new'], 'enum', 'db'],
        ['assetCondition', 'not_in', ['old'], 'enum', 'db'],
        ['locationId', 'in', [3], 'listLong', 'db'],
        ['assignedDepartmentId', 'in', [4], 'listLong', 'db'],
        ['movementStatus', 'in', ['done'], 'enum', 'db'],
        ['asset_vendor', 'in', [5], 'long', 'variable'],
      ])
      const flat = transformBatchQualForServer.mock.calls[0][0][0]
      expect(flat.quals[0]).toEqual({ existing: true })
      expect(flat.quals).toHaveLength(9)
      expect(api.post.mock.calls[0][1].qualDetails).toMatchObject({ type: 'batch', op: 'or' })
    })

    it('skips empty location and department filters', async () => {
      await getAssetMovementInDetailsApi(
        { fromLocation: [], fromDepartment: [] },
        null,
        10,
        0,
        'hardware'
      )
      expect(buildRelationalQualificationStructure).not.toHaveBeenCalled()
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: undefined })
    })

    it('ORs the deleted asset ids qualification with the filters', async () => {
      await getAssetMovementInDetailsApi(
        { ids: [1] },
        null,
        undefined,
        undefined,
        'hardware',
        [7, 8]
      )
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'id',
        'in',
        [7, 8],
        'long',
        'db'
      )
      expect(transformBatchQualForServer).toHaveBeenCalledWith(expect.any(Array), 'and')
      const orCall = transformBatchQualForServer.mock.calls.at(-1)
      expect(orCall[1]).toBe('or')
      expect(orCall[0]).toHaveLength(2)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('handles a missing objectList', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getAssetMovementInDetailsApi({}, null, 1, 0, 'hardware')
      expect(result).toEqual({ items: [], total: 0 })
    })

    it('getAssetsApi handles a missing objectList', async () => {
      api.get.mockResolvedValue({ totalCount: 0 })
      expect(await getAssetsApi(1)).toEqual({ items: [], total: 0 })
    })
  })
})
