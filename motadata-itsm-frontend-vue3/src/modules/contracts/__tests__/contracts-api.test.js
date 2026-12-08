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

vi.mock('@/data/contract', () => ({
  transformContract: vi.fn((data) => ({ ...data, _transformed: true })),
  transformContractForServer: vi.fn((data) => ({ ...data, _forServer: true })),
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({ quals })),
  buildRelationalQualificationStructure: vi.fn((field, operator, value, type, source) => ({
    field,
    operator,
    value,
    type,
    source,
  })),
}))

vi.mock('@ui', () => ({
  successToast: vi.fn(),
}))

import api from '@/api'
import {
  searchContractsApi,
  getContractsApi,
  getApi,
  createApi,
  updateApi,
  getRenewalContractsApi,
  getChildContractsApi,
  renewContractApi,
  deleteApi,
  bulkDeleteApi,
  bulkUnarchiveApi,
  bulkPermanentDeleteApi,
} from '../contracts-api'

describe('contracts-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('searchContractsApi', () => {
    it('calls POST /contract/search/byqual with qualifications', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await searchContractsApi({ quals: [] }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/contract/search/byqual',
        expect.objectContaining({ qualDetails: { quals: [] } }),
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._transformed).toBe(true)
      expect(result.total).toBe(1)
    })

    it('sends empty object when no qualifications provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchContractsApi(undefined, 10, 0)
      expect(api.post).toHaveBeenCalledWith('/contract/search/byqual', {}, expect.any(Object))
    })

    it('passes sortedColumn as sort_by param', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchContractsApi(undefined, 10, 0, 'name')
      expect(api.post).toHaveBeenCalledWith(
        '/contract/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ sort_by: 'name' }) })
      )
    })

    it('uses default size 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchContractsApi(undefined, undefined, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/contract/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })

    it('handles empty objectList gracefully', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await searchContractsApi(undefined, 10, 0)
      expect(result.items).toEqual([])
    })

    it('uses offset 0 when offset is falsy', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchContractsApi(undefined, 10, undefined)
      expect(api.post).toHaveBeenCalledWith(
        '/contract/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0 }) })
      )
    })
  })

  describe('getContractsApi', () => {
    it('builds qualifications when filter has displayName', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getContractsApi({ displayName: 'test' }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/contract/search/byqual',
        expect.objectContaining({ qualDetails: expect.any(Object) }),
        expect.any(Object)
      )
    })

    it('sends undefined qualDetails when no filter matches', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getContractsApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/contract/search/byqual',
        { qualDetails: undefined },
        expect.any(Object)
      )
    })

    it('passes additional params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getContractsApi({}, 10, 0, { extra: 'param' })
      expect(api.post).toHaveBeenCalledWith(
        '/contract/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ extra: 'param' }) })
      )
    })

    it('builds qualifications for ids filter', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getContractsApi({ ids: [1, 2] }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/contract/search/byqual',
        expect.objectContaining({ qualDetails: expect.any(Object) }),
        expect.any(Object)
      )
    })

    it('builds qualifications for parentId === 0', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getContractsApi({ parentId: 0 }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/contract/search/byqual',
        expect.objectContaining({ qualDetails: expect.any(Object) }),
        expect.any(Object)
      )
    })

    it('builds qualifications for contractStatus', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getContractsApi({ contractStatus: ['active'] }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/contract/search/byqual',
        expect.objectContaining({ qualDetails: expect.any(Object) }),
        expect.any(Object)
      )
    })

    it('builds qualifications for selectedName', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getContractsApi({ selectedName: ['contract1'] }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/contract/search/byqual',
        expect.objectContaining({ qualDetails: expect.any(Object) }),
        expect.any(Object)
      )
    })

    it('builds qualifications for exludedIds', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getContractsApi({ exludedIds: [5] }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/contract/search/byqual',
        expect.objectContaining({ qualDetails: expect.any(Object) }),
        expect.any(Object)
      )
    })

    it('builds qualifications for exludedParentIds', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getContractsApi({ exludedParentIds: [10] }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/contract/search/byqual',
        expect.objectContaining({ qualDetails: expect.any(Object) }),
        expect.any(Object)
      )
    })

    it('builds qualifications for exludedRenewalParentIds', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getContractsApi({ exludedRenewalParentIds: [20] }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/contract/search/byqual',
        expect.objectContaining({ qualDetails: expect.any(Object) }),
        expect.any(Object)
      )
    })

    it('transforms returned items', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 10 }], totalCount: 1 })
      const result = await getContractsApi({ displayName: 'x' }, 10, 0)
      expect(result.items[0]._transformed).toBe(true)
      expect(result.total).toBe(1)
    })
  })

  describe('getApi', () => {
    it('calls GET /contract/:id and transforms result', async () => {
      api.get.mockResolvedValueOnce({ id: 5, name: 'C-5' })
      const result = await getApi(5)
      expect(api.get).toHaveBeenCalledWith('/contract/5')
      expect(result._transformed).toBe(true)
    })
  })

  describe('createApi', () => {
    it('calls POST /contract with server-transformed data', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createApi({ displayName: 'Test' })
      expect(api.post).toHaveBeenCalledWith(
        '/contract',
        expect.objectContaining({ _forServer: true }),
        expect.any(Object)
      )
      expect(result._transformed).toBe(true)
    })
  })

  describe('updateApi', () => {
    it('calls PATCH /contract/:id with server-transformed data', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateApi({ id: 1, displayName: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        '/contract/1',
        expect.objectContaining({ _forServer: true }),
        expect.any(Object)
      )
      expect(result._transformed).toBe(true)
    })
  })

  describe('getRenewalContractsApi', () => {
    it('calls GET /contract/renewcontract/:id', async () => {
      api.get.mockResolvedValueOnce({ objectList: [{ id: 2 }], totalCount: 1 })
      const result = await getRenewalContractsApi(1, 10, 0)
      expect(api.get).toHaveBeenCalledWith('/contract/renewcontract/1', {
        params: { offset: 0, size: 10 },
      })
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('uses default size 1000 when limit is undefined', async () => {
      api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRenewalContractsApi(1, undefined, 5)
      expect(api.get).toHaveBeenCalledWith('/contract/renewcontract/1', {
        params: { offset: 5, size: 1000 },
      })
    })

    it('handles empty objectList', async () => {
      api.get.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getRenewalContractsApi(1, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('getChildContractsApi', () => {
    it('calls GET /contract/childcontract/:id', async () => {
      api.get.mockResolvedValueOnce({ objectList: [{ id: 3 }], totalCount: 1 })
      const result = await getChildContractsApi(1, 10, 0)
      expect(api.get).toHaveBeenCalledWith('/contract/childcontract/1', {
        params: { offset: 0, size: 10 },
      })
      expect(result.items).toHaveLength(1)
    })

    it('uses default size when limit is undefined', async () => {
      api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getChildContractsApi(2, undefined, 0)
      expect(api.get).toHaveBeenCalledWith('/contract/childcontract/2', {
        params: { offset: 0, size: 1000 },
      })
    })
  })

  describe('renewContractApi', () => {
    it('calls POST /contract/renewcontract/:id', async () => {
      api.post.mockResolvedValueOnce({ id: 10 })
      const result = await renewContractApi({ displayName: 'Renewed' }, 5)
      expect(api.post).toHaveBeenCalledWith(
        '/contract/renewcontract/5',
        expect.objectContaining({ _forServer: true }),
        expect.any(Object)
      )
      expect(result._transformed).toBe(true)
    })
  })

  describe('deleteApi', () => {
    it('calls DELETE /contract/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteApi(5)
      expect(api.delete).toHaveBeenCalledWith('/contract/5', expect.any(Object))
    })
  })

  describe('bulkDeleteApi', () => {
    it('calls DELETE /contract/bulk/delete with ids', async () => {
      api.delete.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
      const result = await bulkDeleteApi([1, 2])
      expect(api.delete).toHaveBeenCalledWith('/contract/bulk/delete', {
        data: { objectIds: [1, 2] },
      })
      expect(result.failed).toEqual([])
    })

    it('returns failed items when failerIds present', async () => {
      api.delete.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 3: { userMessage: 'Cannot delete' } },
      })
      const result = await bulkDeleteApi([3])
      expect(result.failed).toEqual([{ id: 3, message: 'Cannot delete' }])
    })

    it('handles missing failerIds gracefully', async () => {
      api.delete.mockResolvedValueOnce({ successIds: [1] })
      const result = await bulkDeleteApi([1])
      expect(result.failed).toEqual([])
    })

    it('calls successToast when successIds present', async () => {
      const { successToast } = await import('@ui')
      api.delete.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
      await bulkDeleteApi([1, 2])
      expect(successToast).toHaveBeenCalled()
    })
  })

  describe('bulkUnarchiveApi', () => {
    it('calls PATCH /contract/bulk/unarchive with no message option', async () => {
      api.patch.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
      const result = await bulkUnarchiveApi([1, 2])
      expect(api.patch).toHaveBeenCalledWith('/contract/bulk/unarchive', { objectIds: [1, 2] })
      expect(result.failed).toEqual([])
    })

    it('resolves failed items when failerIds present', async () => {
      api.patch.mockResolvedValueOnce({
        successIds: null,
        failerIds: { 1: { userMessage: 'X' } },
      })
      const result = await bulkUnarchiveApi([1])
      expect(result.failed).toEqual([{ id: 1, message: 'X' }])
    })
  })

  describe('bulkPermanentDeleteApi', () => {
    it('calls DELETE /contract/bulk/permanentdelete with no message option', async () => {
      api.delete.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
      const result = await bulkPermanentDeleteApi([1, 2])
      expect(api.delete).toHaveBeenCalledWith('/contract/bulk/permanentdelete', {
        data: { objectIds: [1, 2] },
      })
      expect(result.failed).toEqual([])
    })

    it('resolves failed items when failerIds present', async () => {
      api.delete.mockResolvedValueOnce({
        successIds: null,
        failerIds: { 1: { userMessage: 'X' } },
      })
      const result = await bulkPermanentDeleteApi([1])
      expect(result.failed).toEqual([{ id: 1, message: 'X' }])
    })
  })
})
