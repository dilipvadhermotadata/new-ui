import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import api from '@api'
import {
  transformAllocation,
  transformAllocationForServer,
  getAllocationsApi,
  createAllocationApi,
  updateAllocationApi,
  bulkDeleteApi,
} from '../allocation-api'

describe('allocation-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformAllocation', () => {
    it('maps server fields to client fields', () => {
      const result = transformAllocation({
        id: 1,
        statusId: 'active',
        quantity: 5,
        targetType: 'user',
        allocatedUserId: 10,
        locationId: 2,
        departmentId: 3,
        assetId: 4,
        description: 'test',
        issuedDate: 150,
        createdById: 7,
        createdTime: 100,
        updatedTime: 200,
        deleteableOob: true,
        updatebleOob: false,
      })
      expect(result.id).toBe(1)
      expect(result.statusId).toBe('active')
      expect(result.quantity).toBe(5)
      expect(result.createdBy).toBe(7)
      expect(result.issuedDate).toBe(150)
      expect(result.updatedAt).toBe(200)
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
    })
  })

  describe('transformAllocationForServer', () => {
    it('maps client fields to server fields', () => {
      const result = transformAllocationForServer({
        statusId: 'active',
        quantity: 3,
        targetType: 'dept',
        allocatedUserId: 5,
        locationId: 1,
        departmentId: 2,
        assetId: 9,
        assetTypeId: 8,
        description: 'desc',
        issuedDate: 1759140000000,
      })
      expect(result.issuedDate).toBe(1759140000000)
      expect(result.statusId).toBe('active')
      expect(result.quantity).toBe(3)
      expect(result.assetTypeId).toBe(8)
      expect(result).not.toHaveProperty('id')
    })

    it('sends explicit empty values for cleared target type and asset so PATCH clears them', () => {
      const result = transformAllocationForServer({
        statusId: 1,
        quantity: 6,
        targetType: undefined,
        assetId: undefined,
      })
      const body = JSON.parse(JSON.stringify(result))
      expect(body).toHaveProperty('targetType', null)
      expect(body).toHaveProperty('assetId', 0)
    })
  })

  describe('getAllocationsApi', () => {
    it('calls api.get with correct URL and returns transformed items', async () => {
      vi.mocked(api.get).mockResolvedValue({
        objectList: [
          { id: 1, status: 'active', quantity: 1, createdById: 2, createdTime: 0, updatedTime: 0 },
        ],
        totalCount: 1,
      })
      const result = await getAllocationsApi(42, 50, 0)
      expect(api.get).toHaveBeenCalledWith('/asset_consumable/42/allocation', expect.any(Object))
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('uses default size 1000 when limit is undefined', async () => {
      vi.mocked(api.get).mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAllocationsApi(1, undefined, 0)
      expect(api.get).toHaveBeenCalledWith(
        '/asset_consumable/1/allocation',
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })
  })

  describe('createAllocationApi', () => {
    it('calls api.post and transforms result', async () => {
      vi.mocked(api.post).mockResolvedValue({
        id: 10,
        status: 'active',
        quantity: 2,
        createdById: 1,
        createdTime: 0,
        updatedTime: 0,
      })
      const result = await createAllocationApi(5, { status: 'active', quantity: 2 })
      expect(api.post).toHaveBeenCalledWith(
        '/asset_consumable/5/allocation',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result.id).toBe(10)
    })
  })

  describe('updateAllocationApi', () => {
    it('calls api.patch and transforms result', async () => {
      vi.mocked(api.patch).mockResolvedValue({
        id: 3,
        status: 'inactive',
        quantity: 1,
        createdById: 1,
        createdTime: 0,
        updatedTime: 0,
      })
      const result = await updateAllocationApi(5, { id: 3, status: 'inactive', quantity: 1 })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset_consumable/5/allocation/3',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result.id).toBe(3)
    })
  })

  describe('bulkDeleteApi', () => {
    it('calls api.delete with correct URL and ids', async () => {
      vi.mocked(api.delete).mockResolvedValue({})
      await bulkDeleteApi(7, [1, 2, 3])
      expect(api.delete).toHaveBeenCalledWith(
        '/asset_consumable/7/allocation/bulk/delete',
        expect.objectContaining({ data: { objectIds: [1, 2, 3] } }),
        expect.any(Object)
      )
    })
  })
})
