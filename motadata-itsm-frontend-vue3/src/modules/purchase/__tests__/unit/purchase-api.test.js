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
  updateReceivedItemApi,
} from '../../purchase-api'

describe('Purchase API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('searchPurchasesApi', () => {
    it('calls POST /purchase/search/byqual with qualifications', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const quals = { field: 'status', value: 'open' }
      const result = await searchPurchasesApi(quals, 10, 0, 'name')
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/search/byqual',
        { qualDetails: quals },
        expect.objectContaining({
          params: { offset: 0, size: 10, sort_by: 'name' },
        })
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0]).toHaveProperty('_list', true)
      expect(result.total).toBe(1)
    })

    it('uses defaults when params are undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await searchPurchasesApi(null, undefined, undefined, null)
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/search/byqual',
        {},
        expect.objectContaining({
          params: { offset: 0, size: 1000 },
        })
      )
      expect(result.items).toEqual([])
    })
  })

  describe('getApi', () => {
    it('calls GET /{moduleName}/{id} and transforms', async () => {
      api.get.mockResolvedValueOnce({ id: 5, name: 'PO-5' })
      const result = await getApi('purchase', 5)
      expect(api.get).toHaveBeenCalledWith('purchase/5')
      expect(result).toHaveProperty('_detail', true)
    })
  })

  describe('updateApi', () => {
    it('calls PATCH /purchase/{id} with transformed data', async () => {
      api.patch.mockResolvedValueOnce({ id: 5, name: 'Updated' })
      const result = await updateApi({ id: 5, displayName: 'New Name' })
      expect(api.patch).toHaveBeenCalledWith(
        '/purchase/5',
        expect.objectContaining({ displayName: 'New Name', _server: true }),
        expect.any(Object)
      )
      expect(result).toHaveProperty('_detail', true)
    })
  })

  describe('createApi', () => {
    it('calls POST /purchase with transformed data', async () => {
      api.post.mockResolvedValueOnce({ id: 10 })
      await createApi({ displayName: 'New PO' })
      expect(api.post).toHaveBeenCalledWith(
        '/purchase',
        expect.objectContaining({ displayName: 'New PO', _server: true }),
        expect.any(Object)
      )
    })
  })

  describe('createOrderPOApi', () => {
    it('calls POST /purchase/order/{id}', async () => {
      api.post.mockResolvedValueOnce({})
      await createOrderPOApi({ orderedDate: 123 }, 5)
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/order/5',
        { orderedDate: 123 },
        expect.any(Object)
      )
    })
  })

  describe('bulkUpdateApi', () => {
    it('calls PATCH purchase/bulk/update with correct payload', async () => {
      api.patch.mockResolvedValueOnce({
        successIds: [1, 2],
        failerIds: { 3: { userMessage: 'Failed' } },
      })
      const result = await bulkUpdateApi([1, 2, 3], { statusId: 10 })
      expect(api.patch).toHaveBeenCalledWith(
        'purchase/bulk/update',
        expect.objectContaining({
          objectIds: [1, 2, 3],
          updateMap: expect.objectContaining({ statusId: 10, _server: true }),
        }),
        expect.any(Object)
      )
      expect(result.failed).toHaveLength(1)
      expect(result.failed[0]).toEqual({ id: 3, message: 'Failed' })
    })

    it('handles empty failerIds', async () => {
      api.patch.mockResolvedValueOnce({ successIds: [1], failerIds: null })
      const result = await bulkUpdateApi([1], { statusId: 10 })
      expect(result.failed).toEqual([])
    })
  })

  describe('deleteApi', () => {
    it('calls DELETE /purchase/{id}', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteApi(5)
      expect(api.delete).toHaveBeenCalledWith('/purchase/5', expect.any(Object))
    })
  })

  describe('bulkDeleteApi', () => {
    it('calls DELETE /purchase/bulk/delete with objectIds', async () => {
      api.delete.mockResolvedValueOnce({})
      await bulkDeleteApi([1, 2])
      expect(api.delete).toHaveBeenCalledWith(
        '/purchase/bulk/delete',
        expect.objectContaining({ data: { objectIds: [1, 2] } })
      )
    })
  })

  describe('bulkUnarchiveApi', () => {
    it('calls POST /purchase/bulk/restore', async () => {
      api.post.mockResolvedValueOnce({})
      await bulkUnarchiveApi([1, 2])
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/bulk/restore',
        { objectIds: [1, 2] },
        expect.any(Object)
      )
    })
  })

  describe('updateReceivedItemApi', () => {
    it('calls PATCH /purchase/item/{id} with transformed data', async () => {
      api.patch.mockResolvedValueOnce({ id: 5 })
      const result = await updateReceivedItemApi({ id: 5, quantity: 3 })
      expect(api.patch).toHaveBeenCalledWith(
        '/purchase/item/5',
        expect.objectContaining({ quantity: 3, _server: true }),
        expect.any(Object)
      )
      expect(result).toHaveProperty('_detail', true)
    })
  })
})
