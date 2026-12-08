import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    post: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@/data/purchase-management', () => ({
  transformCostCenterForServer: vi.fn((d) => ({ ...d, _server: true })),
  transformCostCenterForClient: vi.fn((d) => ({ ...d, _client: true })),
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((field, op, val, type, src) => ({
    field,
    op,
    val,
    type,
    src,
  })),
}))

import Api from '@/api'
import {
  getCostCentersApi,
  createCostCenterApi,
  deleteCostCenterApi,
  updateCostCenterApi,
} from '../cost-center-api'

describe('api/cost-center-api.js', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('getCostCentersApi', () => {
    it('POSTs to /purchase/costcenter/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getCostCentersApi({})
      expect(Api.post).toHaveBeenCalledWith(
        '/purchase/costcenter/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('sends offset and size as query params', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getCostCentersApi({}, 25, 5)
      const opts = Api.post.mock.calls[0][2]
      expect(opts.params.offset).toBe(5)
      expect(opts.params.size).toBe(25)
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getCostCentersApi({}, undefined, 0)
      expect(Api.post.mock.calls[0][2].params.size).toBe(1000)
    })

    it('includes qualDetails when filter.name is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getCostCentersApi({ name: 'IT' })
      expect(Api.post.mock.calls[0][1].qualDetails).toBeDefined()
    })

    it('omits qualDetails when filter.name is absent', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getCostCentersApi({})
      expect(Api.post.mock.calls[0][1].qualDetails).toBeUndefined()
    })

    it('omits qualDetails when filter is null', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getCostCentersApi(null)
      expect(Api.post.mock.calls[0][1].qualDetails).toBeUndefined()
    })

    it('returns transformed items and total', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getCostCentersApi({})
      expect(result.items[0]._client).toBe(true)
      expect(result.total).toBe(1)
    })

    it('sends sort_by when sortedColumn is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getCostCentersApi({}, 10, 0, 'name')
      expect(Api.post.mock.calls[0][2].params.sort_by).toBe('name')
    })
  })

  describe('createCostCenterApi', () => {
    it('POSTs to /purchase/costcenter with server-transformed payload', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createCostCenterApi({ name: 'Finance' })
      expect(Api.post).toHaveBeenCalledWith(
        '/purchase/costcenter',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
    })

    it('returns a client-transformed cost center', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      expect((await createCostCenterApi({ name: 'Finance' }))._client).toBe(true)
    })
  })

  describe('deleteCostCenterApi', () => {
    it('DELETEs /purchase/costcenter/{id}', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteCostCenterApi(42)
      expect(Api.delete).toHaveBeenCalledWith('/purchase/costcenter/42', expect.any(Object))
    })
  })

  describe('updateCostCenterApi', () => {
    it('PATCHes /purchase/costcenter/{id} with server-transformed payload', async () => {
      Api.patch.mockResolvedValueOnce({ id: 5 })
      await updateCostCenterApi({ id: 5, name: 'Updated' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/purchase/costcenter/5',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
    })

    it('returns a client-transformed cost center', async () => {
      Api.patch.mockResolvedValueOnce({ id: 5 })
      expect((await updateCostCenterApi({ id: 5 }))._client).toBe(true)
    })
  })
})

describe('cost-center-api empty-response fallback', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns an empty cost center list when the server omits objectList', async () => {
    Api.post.mockResolvedValueOnce({ totalCount: 0 })

    const result = await getCostCentersApi({}, 25, 0)

    expect(result).toEqual({ items: [], total: 0 })
  })
})
