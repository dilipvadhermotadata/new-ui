import { describe, it, expect, vi, beforeEach } from 'vitest'

// gl-code-api.js uses `import api from '@api'`
vi.mock('@api', () => ({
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
  transformGlCodeForServer: vi.fn((d) => ({ ...d, _server: true })),
  transformGlCodeForClient: vi.fn((d) => ({ ...d, _client: true })),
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

import Api from '@api'
import { getGlCodesApi, createGlCodeApi, deleteGlCodeApi, updateGlCodeApi } from '../gl-code-api'

describe('api/gl-code-api.js', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('getGlCodesApi', () => {
    it('POSTs to /purchase/glcode/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getGlCodesApi({})
      expect(Api.post).toHaveBeenCalledWith(
        '/purchase/glcode/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('sends offset and size as query params', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getGlCodesApi({}, 50, 10)
      const opts = Api.post.mock.calls[0][2]
      expect(opts.params.offset).toBe(10)
      expect(opts.params.size).toBe(50)
    })

    it('defaults offset to 0 when not provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getGlCodesApi({})
      expect(Api.post.mock.calls[0][2].params.offset).toBe(0)
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getGlCodesApi({}, undefined, 0)
      expect(Api.post.mock.calls[0][2].params.size).toBe(1000)
    })

    it('does NOT default to 1000 when limit is 0', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getGlCodesApi({}, 0, 0)
      expect(Api.post.mock.calls[0][2].params.size).toBe(0)
    })

    it('includes qualDetails when filter.glCode is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getGlCodesApi({ glCode: 'ACC-001' })
      expect(Api.post.mock.calls[0][1].qualDetails).toBeDefined()
    })

    it('omits qualDetails when filter.glCode is empty', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getGlCodesApi({ glCode: '' })
      expect(Api.post.mock.calls[0][1].qualDetails).toBeUndefined()
    })

    it('returns transformed items and total', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getGlCodesApi({})
      expect(result.items[0]._client).toBe(true)
      expect(result.total).toBe(1)
    })

    it('sends sort_by when sortedColumn is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getGlCodesApi({}, 10, 0, 'glCode')
      expect(Api.post.mock.calls[0][2].params.sort_by).toBe('glCode')
    })
  })

  describe('createGlCodeApi', () => {
    it('POSTs to /purchase/glcode with server-transformed payload', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createGlCodeApi({ glCode: 'X' })
      expect(Api.post).toHaveBeenCalledWith(
        '/purchase/glcode',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
    })

    it('returns a client-transformed GL code', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      expect((await createGlCodeApi({ glCode: 'X' }))._client).toBe(true)
    })
  })

  describe('deleteGlCodeApi', () => {
    it('DELETEs /purchase/glcode/{id}', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteGlCodeApi(7)
      expect(Api.delete).toHaveBeenCalledWith('/purchase/glcode/7', expect.any(Object))
    })
  })

  describe('updateGlCodeApi', () => {
    it('PATCHes /purchase/glcode/{id} with server-transformed payload', async () => {
      Api.patch.mockResolvedValueOnce({ id: 3 })
      await updateGlCodeApi({ id: 3, glCode: 'Y' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/purchase/glcode/3',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
    })

    it('returns a client-transformed GL code', async () => {
      Api.patch.mockResolvedValueOnce({ id: 3 })
      expect((await updateGlCodeApi({ id: 3 }))._client).toBe(true)
    })
  })
})

describe('gl-code-api empty-response fallback', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns an empty gl code list when the server omits objectList', async () => {
    Api.post.mockResolvedValueOnce({ totalCount: 0 })

    const result = await getGlCodesApi({}, 25, 0)

    expect(result).toEqual({ items: [], total: 0 })
  })
})
