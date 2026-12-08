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
  transformQuantity,
  transformQuantityForServer,
  getQuantitiesApi,
  createQuantityApi,
  updateQuantityApi,
  bulkDeleteApi,
} from '../quantity-api'

describe('quantity-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformQuantity', () => {
    it('maps server fields to client fields', () => {
      const result = transformQuantity({
        id: 1,
        quantity: 10,
        purchaseDate: '2024-01-01',
        currencyId: 2,
        purchaseCost: 500,
        expiryDate: '2025-01-01',
        vendorId: 3,
        barCode: 'ABC123',
        fileAttachments: [],
        description: 'test',
        createdById: 5,
        createdTime: 100,
        updatedTime: 200,
        deleteableOob: true,
        updatebleOob: false,
      })
      expect(result.id).toBe(1)
      expect(result.quantity).toBe(10)
      expect(result.barCode).toBe('ABC123')
      expect(result.createdBy).toBe(5)
      expect(result.createdAt).toBe(100)
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
    })
  })

  describe('transformQuantityForServer', () => {
    it('maps client fields to server format', () => {
      const result = transformQuantityForServer({
        quantity: 5,
        purchaseDate: '2024-01-01',
        currencyId: 1,
        purchaseCost: 100,
        vendorId: 2,
        barCode: 'XYZ',
        fileAttachments: [],
        description: 'desc',
      })
      expect(result.quantity).toBe(5)
      expect(result.barCode).toBe('XYZ')
      expect(result).not.toHaveProperty('id')
    })
  })

  describe('getQuantitiesApi', () => {
    it('calls api.get and returns transformed items', async () => {
      vi.mocked(api.get).mockResolvedValue({
        objectList: [{ id: 1, quantity: 2, createdById: 1, createdTime: 0, updatedTime: 0 }],
        totalCount: 1,
      })
      const result = await getQuantitiesApi(10, 50, 0)
      expect(api.get).toHaveBeenCalledWith('/asset_consumable/10/quantity', expect.any(Object))
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('uses default size 1000 when limit is undefined', async () => {
      vi.mocked(api.get).mockResolvedValue({ objectList: [], totalCount: 0 })
      await getQuantitiesApi(1, undefined, 0)
      expect(api.get).toHaveBeenCalledWith(
        '/asset_consumable/1/quantity',
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })
  })

  describe('createQuantityApi', () => {
    it('calls api.post and transforms result', async () => {
      vi.mocked(api.post).mockResolvedValue({ id: 5, quantity: 3, createdById: 1, createdTime: 0, updatedTime: 0 })
      const result = await createQuantityApi(10, { quantity: 3 })
      expect(api.post).toHaveBeenCalledWith('/asset_consumable/10/quantity', expect.any(Object), expect.any(Object))
      expect(result.id).toBe(5)
    })
  })

  describe('updateQuantityApi', () => {
    it('calls api.patch and transforms result', async () => {
      vi.mocked(api.patch).mockResolvedValue({ id: 2, quantity: 7, createdById: 1, createdTime: 0, updatedTime: 0 })
      const result = await updateQuantityApi(10, { id: 2, quantity: 7 })
      expect(api.patch).toHaveBeenCalledWith('/asset_consumable/10/quantity/2', expect.any(Object), expect.any(Object))
      expect(result.id).toBe(2)
    })
  })

  describe('bulkDeleteApi', () => {
    it('calls api.delete with correct URL and ids', async () => {
      vi.mocked(api.delete).mockResolvedValue({})
      await bulkDeleteApi(10, [1, 2])
      expect(api.delete).toHaveBeenCalledWith(
        '/asset_consumable/10/quantity/bulk/delete',
        expect.objectContaining({ data: { objectIds: [1, 2] } }),
        expect.any(Object)
      )
    })
  })
})
