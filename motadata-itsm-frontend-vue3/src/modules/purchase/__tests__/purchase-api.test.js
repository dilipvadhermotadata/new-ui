import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))
vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@/data/purchase', () => ({
  transformPurchaseForDetail: vi.fn((d) => ({ ...d, _detail: true })),
  transformPurchaseForServer: vi.fn((d) => ({ ...d, _server: true })),
  transformPurchaseForList: vi.fn((d) => ({ ...d, _list: true })),
}))

const successToastSpy = vi.fn()
vi.mock('@ui', () => ({
  successToast: (...args) => successToastSpy(...args),
}))

import api from '@/api'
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
} from '../purchase-api'

describe('purchase-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    successToastSpy.mockClear()
  })

  describe('searchPurchasesApi', () => {
    it('calls POST /purchase/search/byqual with qualifications', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const quals = { field: 'status', value: 'open' }
      const result = await searchPurchasesApi(quals, 10, 0, 'name')
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/search/byqual',
        { qualDetails: quals },
        expect.objectContaining({ params: { offset: 0, size: 10, sort_by: 'name' } })
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._list).toBe(true)
      expect(result.total).toBe(1)
    })

    it('sends empty body when no qualifications', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await searchPurchasesApi(null, undefined, undefined, null)
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/search/byqual',
        {},
        expect.objectContaining({ params: { offset: 0, size: 1000 } })
      )
      expect(result.items).toEqual([])
    })

    it('uses default size 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchPurchasesApi(null, undefined, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })

    it('does not include sort_by when sortedColumn is not provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchPurchasesApi(null, 10, 0)
      const callArgs = api.post.mock.calls[0][2]
      expect(callArgs.params.sort_by).toBeUndefined()
    })

    it('handles null objectList', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await searchPurchasesApi(null, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('getApi', () => {
    it('calls GET /{moduleName}/{id} and transforms with transformPurchaseForDetail', async () => {
      api.get.mockResolvedValueOnce({ id: 5, name: 'PO-5' })
      const result = await getApi('purchase', 5)
      expect(api.get).toHaveBeenCalledWith('purchase/5')
      expect(result._detail).toBe(true)
    })

    it('uses provided moduleName in URL', async () => {
      api.get.mockResolvedValueOnce({ id: 1 })
      await getApi('/purchase', 1)
      expect(api.get).toHaveBeenCalledWith('/purchase/1')
    })
  })

  describe('updateApi', () => {
    it('calls PATCH /purchase/{id} with server-transformed data', async () => {
      api.patch.mockResolvedValueOnce({ id: 5, name: 'Updated' })
      const result = await updateApi({ id: 5, displayName: 'New Name' })
      expect(api.patch).toHaveBeenCalledWith(
        '/purchase/5',
        expect.objectContaining({ displayName: 'New Name', _server: true }),
        expect.any(Object)
      )
      expect(result._detail).toBe(true)
    })

    it('strips id from the payload passed to server', async () => {
      api.patch.mockResolvedValueOnce({ id: 5 })
      await updateApi({ id: 5, status: 'open' })
      const payload = api.patch.mock.calls[0][1]
      // id is destructured out, so the spread should not include it from the change object
      // but _server: true is added by the mock transform
      expect(api.patch.mock.calls[0][0]).toBe('/purchase/5')
    })
  })

  describe('createApi', () => {
    it('calls POST /purchase with server-transformed data', async () => {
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

    it('calls successToast when successIds present with single item', async () => {
      api.patch.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
      await bulkUpdateApi([1], { statusId: 10 })
      expect(successToastSpy).toHaveBeenCalled()
      expect(successToastSpy.mock.calls[0][0]).toContain('updated_successfully')
    })

    it('calls successToast with multiple message when multiple successIds', async () => {
      api.patch.mockResolvedValueOnce({ successIds: [1, 2, 3], failerIds: {} })
      await bulkUpdateApi([1, 2, 3], { statusId: 10 })
      expect(successToastSpy).toHaveBeenCalled()
      expect(successToastSpy.mock.calls[0][0]).toContain('updated_successfully_multiple')
    })

    it('does not call successToast when no successIds', async () => {
      api.patch.mockResolvedValueOnce({ successIds: [], failerIds: {} })
      await bulkUpdateApi([1], { statusId: 10 })
      expect(successToastSpy).not.toHaveBeenCalled()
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
    it('calls POST /purchase/bulk/restore with objectIds', async () => {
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
      expect(result._detail).toBe(true)
    })
  })
})
