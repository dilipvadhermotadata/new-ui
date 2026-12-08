import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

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

vi.mock('@data/asset-movement', () => ({
  transformAssetMovement: vi.fn((d) => ({ ...d, transformed: true })),
  transformAsset: vi.fn((d) => ({ ...d, assetTransformed: true })),
  transformAssetMovementForServer: vi.fn((d) => ({ ...d, server: true })),
}))

// asset-movement-api.js imports from '@api' (not '@/api')
import api from '@api'
import {
  getAssetMovementApi,
  getMovementApi,
  updateMovementApi,
  getAssetsApi,
  updateAssetsApi,
  createAssetMovementApi,
  getAssetMovementInDetailsApi,
} from '../../api/asset-movement-api'

describe('asset-movement-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAssetMovementApi', () => {
    it('posts to asset/movement/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAssetMovementApi(null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'asset/movement/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('includes qualDetails when qualifications provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAssetMovementApi({ field: 'id' }, 10, 0)
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[1]).toHaveProperty('qualDetails')
    })

    it('does not include qualDetails when qualifications is null', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAssetMovementApi(null, 10, 0)
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[1].qualDetails).toBeUndefined()
    })

    it('maps items through transformAssetMovement', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAssetMovementApi(null, 10, 0)
      result.items.forEach((item) => expect(item.transformed).toBe(true))
    })

    it('includes sort_by param when sortedColumn provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAssetMovementApi(null, 10, 0, 'name:asc')
      expect(api.post).toHaveBeenCalledWith(
        'asset/movement/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ sort_by: 'name:asc' }),
        })
      )
    })

    it('uses defaults when limit/offset not provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAssetMovementApi(null)
      expect(api.post).toHaveBeenCalledWith(
        'asset/movement/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0, size: 1000 }) })
      )
    })
  })

  describe('getMovementApi', () => {
    it('gets /asset/movement/:id', async () => {
      api.get.mockResolvedValueOnce({ id: 2 })
      await getMovementApi(2)
      expect(api.get).toHaveBeenCalledWith('/asset/movement/2')
    })

    it('returns transformed result', async () => {
      api.get.mockResolvedValueOnce({ id: 2 })
      const result = await getMovementApi(2)
      expect(result.transformed).toBe(true)
    })
  })

  describe('updateMovementApi', () => {
    it('patches to /asset/movement/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      await updateMovementApi({ id: 3, status: 'active' })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/movement/3',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns transformed result', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      const result = await updateMovementApi({ id: 3 })
      expect(result.transformed).toBe(true)
    })
  })

  describe('getAssetsApi', () => {
    it('gets /asset/movement/:id/assets by default', async () => {
      api.get.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAssetsApi(5)
      expect(api.get).toHaveBeenCalledWith('/asset/movement/5/assets')
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('gets /myapproval/asset/movement/:id/assets when isApproval=true', async () => {
      api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAssetsApi(5, true)
      expect(api.get).toHaveBeenCalledWith('/myapproval/asset/movement/5/assets')
    })

    it('maps items through transformAsset', async () => {
      api.get.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAssetsApi(5)
      result.items.forEach((item) => expect(item.assetTransformed).toBe(true))
    })
  })

  describe('updateAssetsApi', () => {
    it('patches to /asset/movement/:movementId/asset/:assetId', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      await updateAssetsApi(10, 20, { status: 'moved' })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/movement/10/asset/20',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns transformed result', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateAssetsApi(10, 20, {})
      expect(result.transformed).toBe(true)
    })
  })

  describe('createAssetMovementApi', () => {
    it('posts to /asset/movement', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createAssetMovementApi({ name: 'Movement 1' })
      expect(api.post).toHaveBeenCalledWith(
        '/asset/movement',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns transformed result', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createAssetMovementApi({ name: 'Movement 1' })
      expect(result.transformed).toBe(true)
    })
  })

  describe('getAssetMovementInDetailsApi', () => {
    it('posts to /asset/movement/:assetType/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAssetMovementInDetailsApi({}, null, 10, 0, 'computer', null)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/movement/computer/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('maps items through transformAssetMovement and attaches statusId', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, statusId: 99 }],
        totalCount: 1,
      })
      const result = await getAssetMovementInDetailsApi({}, null, 10, 0, 'computer', null)
      expect(result.items[0].transformed).toBe(true)
      expect(result.items[0].statusId).toBe(99)
    })

    it('handles null objectList', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getAssetMovementInDetailsApi({}, null, 10, 0, 'computer', null)
      expect(result.items).toEqual([])
    })
  })
})
