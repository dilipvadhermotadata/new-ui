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
  transformAddressForServer: vi.fn((d) => ({ ...d, _server: true })),
  transformAddressForClient: vi.fn((d) => ({ ...d, _client: true })),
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
import { getAddressApi, createAddressApi, deleteAddressApi, updateAddressApi } from '../address-api'

describe('api/address-api.js', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('getAddressApi', () => {
    it('POSTs to /address/template/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAddressApi({})
      expect(Api.post).toHaveBeenCalledWith(
        '/address/template/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('sends offset and size as query params', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAddressApi({}, 30, 60)
      const opts = Api.post.mock.calls[0][2]
      expect(opts.params.offset).toBe(60)
      expect(opts.params.size).toBe(30)
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAddressApi({}, undefined, 0)
      expect(Api.post.mock.calls[0][2].params.size).toBe(1000)
    })

    it('defaults offset to 0 when not provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAddressApi({})
      expect(Api.post.mock.calls[0][2].params.offset).toBe(0)
    })

    it('includes qualDetails when filter.name is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAddressApi({ name: 'HQ' })
      expect(Api.post.mock.calls[0][1].qualDetails).toBeDefined()
    })

    it('omits qualDetails when filter.name is absent', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAddressApi({})
      expect(Api.post.mock.calls[0][1].qualDetails).toBeUndefined()
    })

    it('returns transformed items and total', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAddressApi({})
      expect(result.items[0]._client).toBe(true)
      expect(result.total).toBe(1)
    })

    it('sends sort_by when sortedColumn is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAddressApi({}, 10, 0, 'name')
      expect(Api.post.mock.calls[0][2].params.sort_by).toBe('name')
    })
  })

  describe('createAddressApi', () => {
    it('POSTs to /address/template with server-transformed payload', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createAddressApi({ name: 'HQ', city: 'Mumbai' })
      expect(Api.post).toHaveBeenCalledWith(
        '/address/template',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
    })

    it('returns a client-transformed address', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      expect((await createAddressApi({ name: 'HQ' }))._client).toBe(true)
    })
  })

  describe('deleteAddressApi', () => {
    it('DELETEs /address/template/{id}', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteAddressApi(99)
      expect(Api.delete).toHaveBeenCalledWith('/address/template/99', expect.any(Object))
    })
  })

  describe('updateAddressApi', () => {
    it('PATCHes /address/template/{id} with server-transformed payload', async () => {
      Api.patch.mockResolvedValueOnce({ id: 4 })
      await updateAddressApi({ id: 4, name: 'Branch' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/address/template/4',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
    })

    it('returns a client-transformed address', async () => {
      Api.patch.mockResolvedValueOnce({ id: 4 })
      expect((await updateAddressApi({ id: 4 }))._client).toBe(true)
    })
  })
})

describe('address-api empty-response fallback', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns an empty address list when the server omits objectList', async () => {
    Api.post.mockResolvedValueOnce({ totalCount: 0 })

    const result = await getAddressApi({}, 25, 0)

    expect(result).toEqual({ items: [], total: 0 })
  })
})
