import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@/data/purchase', () => ({
  transformPurchaseForDetail: vi.fn((d) => ({ ...d, _detail: true })),
  transformPurchaseForServer: vi.fn((d) => ({ ...d, _server: true })),
  transformPurchaseForList: vi.fn((d) => ({ ...d, _list: true })),
}))

import {
  searchPurchasesApi,
  getApi,
  updateApi,
  createApi,
  createOrderPOApi,
  bulkUpdateApi,
  deleteApi,
  bulkDeleteApi,
  bulkUnarchiveApi,
} from '../../purchase-api'
import { getPurchaseStatusSystemName } from '../../helpers/status'

describe('Integration: Purchase Status Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Full lifecycle: Generated → Approved → Ordered → Received → Closed', () => {
    it('Step 1: Create purchase (Generated status)', async () => {
      api.post.mockResolvedValueOnce({ id: 1, statusId: 100 })
      const result = await createApi({ displayName: 'PO-001', statusId: 100 })
      expect(api.post).toHaveBeenCalledWith(
        '/purchase',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
    })

    it('Step 2: Update status to Approved', async () => {
      api.patch.mockResolvedValueOnce({ id: 1, statusId: 200 })
      const result = await updateApi({ id: 1, statusId: 200 })
      expect(api.patch).toHaveBeenCalledWith(
        '/purchase/1',
        expect.objectContaining({ statusId: 200, _server: true }),
        expect.any(Object)
      )
      expect(result).toHaveProperty('_detail', true)
    })

    it('Step 3: Create Order PO (moves to Ordered)', async () => {
      api.post.mockResolvedValueOnce({ id: 1, orderedDate: 1234567890 })
      await createOrderPOApi({ orderedDate: 1234567890 }, 1)
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/order/1',
        { orderedDate: 1234567890 },
        expect.any(Object)
      )
    })

    it('Step 4: Fetch updated purchase', async () => {
      api.get.mockResolvedValueOnce({ id: 1, statusId: 300 })
      const result = await getApi('purchase', 1)
      expect(result).toHaveProperty('_detail', true)
    })
  })

  describe('Bulk operations', () => {
    it('bulk update multiple purchases', async () => {
      api.patch.mockResolvedValueOnce({
        successIds: [1, 2, 3],
        failerIds: {},
      })
      const result = await bulkUpdateApi([1, 2, 3], { statusId: 200 })
      expect(result.failed).toEqual([])
    })

    it('bulk update with partial failures', async () => {
      api.patch.mockResolvedValueOnce({
        successIds: [1],
        failerIds: {
          2: { userMessage: 'Locked' },
          3: { userMessage: 'Permission denied' },
        },
      })
      const result = await bulkUpdateApi([1, 2, 3], { statusId: 200 })
      expect(result.failed).toHaveLength(2)
      expect(result.failed[0]).toEqual({ id: 2, message: 'Locked' })
      expect(result.failed[1]).toEqual({ id: 3, message: 'Permission denied' })
    })

    it('bulk delete (archive)', async () => {
      api.delete.mockResolvedValueOnce({})
      await bulkDeleteApi([1, 2])
      expect(api.delete).toHaveBeenCalledWith(
        '/purchase/bulk/delete',
        expect.objectContaining({ data: { objectIds: [1, 2] } })
      )
    })

    it('bulk unarchive', async () => {
      api.post.mockResolvedValueOnce({})
      await bulkUnarchiveApi([1, 2])
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/bulk/restore',
        { objectIds: [1, 2] },
        expect.any(Object)
      )
    })
  })

  describe('Status constants verification', () => {
    it('all statuses are mapped correctly', () => {
      expect(getPurchaseStatusSystemName.generated).toBe('Generated')
      expect(getPurchaseStatusSystemName.approved).toBe('Approved')
      expect(getPurchaseStatusSystemName.ordered).toBe('Ordered')
      expect(getPurchaseStatusSystemName.received).toBe('Received')
      expect(getPurchaseStatusSystemName.closed).toBe('Closed')
      expect(getPurchaseStatusSystemName.cancelled).toBe('Cancelled')
    })
  })

  describe('Search with pagination', () => {
    it('fetches first page', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }, { id: 2 }],
        totalCount: 50,
      })
      const result = await searchPurchasesApi(null, 10, 0, null)
      expect(result.items).toHaveLength(2)
      expect(result.total).toBe(50)
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/search/byqual',
        {},
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
    })

    it('fetches second page', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 11 }],
        totalCount: 50,
      })
      const result = await searchPurchasesApi(null, 10, 10, null)
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/search/byqual',
        {},
        expect.objectContaining({ params: { offset: 10, size: 10 } })
      )
    })

    it('applies sort_by parameter', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchPurchasesApi(null, 10, 0, 'createdTime')
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/search/byqual',
        {},
        expect.objectContaining({
          params: { offset: 0, size: 10, sort_by: 'createdTime' },
        })
      )
    })
  })
})
