import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((f, op, v) => ({ field: f, op, value: v })),
  transformBatchQualForServer: vi.fn((q, op) => ({ batch: q, op })),
}))
vi.mock('@data/asset-movement', () => ({
  transformAssetMovement: vi.fn((d) => ({
    id: d.id,
    movementType: d.movementType,
    status: d.status,
  })),
  transformAsset: vi.fn((d) => ({ id: d.id })),
  transformAssetMovementForServer: vi.fn((d) => ({ ...d })),
}))

import Api from '@api'
import {
  getAssetMovementApi,
  getMovementApi,
  createAssetMovementApi,
  updateMovementApi,
  getAssetsApi,
} from '../../api/asset-movement-api'

describe('Asset Movement Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  describe('List flow', () => {
    it('fetches asset movements with default pagination', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, movementType: 'asset_transfer', status: 'requested' }],
        totalCount: 1,
      })
      const result = await getAssetMovementApi(null, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        'asset/movement/search/byqual',
        {},
        expect.objectContaining({ params: expect.objectContaining({ offset: 0, size: 10 }) })
      )
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('passes sort parameter when provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAssetMovementApi(null, 10, 0, 'createdTime')
      expect(Api.post).toHaveBeenCalledWith(
        'asset/movement/search/byqual',
        {},
        expect.objectContaining({ params: expect.objectContaining({ sort_by: 'createdTime' }) })
      )
    })
  })

  describe('Create flow', () => {
    it('creates a send-to-repair movement', async () => {
      Api.post.mockResolvedValueOnce({
        id: 10,
        movementType: 'send_to_repair',
        status: 'requested',
      })
      const result = await createAssetMovementApi({ movementType: 'send_to_repair' })
      expect(Api.post).toHaveBeenCalledWith(
        '/asset/movement',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 10)
      expect(result).toHaveProperty('movementType', 'send_to_repair')
    })

    it('creates an asset transfer movement', async () => {
      Api.post.mockResolvedValueOnce({
        id: 11,
        movementType: 'asset_transfer',
        status: 'requested',
      })
      const result = await createAssetMovementApi({ movementType: 'asset_transfer' })
      expect(result).toHaveProperty('movementType', 'asset_transfer')
    })
  })

  describe('View flow', () => {
    it('fetches movement detail by id', async () => {
      Api.get.mockResolvedValueOnce({ id: 5, movementType: 'asset_transfer', status: 'requested' })
      const result = await getMovementApi(5)
      expect(Api.get).toHaveBeenCalledWith('/asset/movement/5')
      expect(result).toHaveProperty('id', 5)
    })

    it('fetches assets for a movement', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [{ id: 100 }, { id: 101 }], totalCount: 2 })
      const result = await getAssetsApi(5)
      expect(Api.get).toHaveBeenCalledWith('/asset/movement/5/assets')
      expect(result.items).toHaveLength(2)
      expect(result.total).toBe(2)
    })

    it('fetches assets for approval view', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAssetsApi(5, true)
      expect(Api.get).toHaveBeenCalledWith('/myapproval/asset/movement/5/assets')
    })
  })

  describe('Update flow', () => {
    it('updates movement status to completed', async () => {
      Api.patch.mockResolvedValueOnce({ id: 5, status: 'completed' })
      const result = await updateMovementApi({ id: 5, status: 'completed' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/asset/movement/5',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('status', 'completed')
    })
  })
})
