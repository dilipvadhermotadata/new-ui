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

vi.mock('@/data/release-reason-type', () => ({
  transformReasonType: vi.fn((d) => ({ ...d, _client: true })),
  transformReasonTypeForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

vi.mock('@/data/qualification', () => ({
  buildNameFilterQuery: vi.fn((name) => ({ field: 'name', val: name })),
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
}))

vi.mock('lodash/sortBy', () => ({
  default: vi.fn((arr) => arr),
}))

import Api from '@/api'
import {
  getReasonTypesApi,
  createReasonTypeApi,
  removeReasonTypeApi,
  updateReasonTypeApi,
} from '../reason-type-api'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

describe('api/reason-type-api.js', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('getReasonTypesApi', () => {
    it('POSTs to /release/reasontype/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getReasonTypesApi({})
      expect(Api.post).toHaveBeenCalledWith(
        '/release/reasontype/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('sends size and offset as query params', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getReasonTypesApi({}, 20, 40)
      const opts = Api.post.mock.calls[0][2]
      expect(opts.params.size).toBe(20)
      expect(opts.params.offset).toBe(40)
    })

    it('defaults size to 1000 when pageSize is undefined', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getReasonTypesApi({}, undefined, 0)
      expect(Api.post.mock.calls[0][2].params.size).toBe(1000)
    })

    it('defaults offset to 0 when not provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getReasonTypesApi({})
      expect(Api.post.mock.calls[0][2].params.offset).toBe(0)
    })

    it('includes qualDetails when filter.name is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getReasonTypesApi({ name: 'Planned' })
      expect(Api.post.mock.calls[0][1].qualDetails).toBeDefined()
    })

    it('includes qualDetails when filter.selectedName is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getReasonTypesApi({ selectedName: 'Unplanned' })
      expect(Api.post.mock.calls[0][1].qualDetails).toBeDefined()
    })

    it('omits qualDetails when filter has no name/selectedName/quals', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getReasonTypesApi({})
      expect(Api.post.mock.calls[0][1].qualDetails).toBeUndefined()
    })

    it('returns transformed items and total', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 10 }], totalCount: 1 })
      const result = await getReasonTypesApi({})
      expect(result.items[0]._client).toBe(true)
      expect(result.total).toBe(1)
    })

    it('handles null objectList gracefully', async () => {
      Api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getReasonTypesApi({})
      expect(result.items).toHaveLength(0)
    })
  })

  describe('createReasonTypeApi', () => {
    it('POSTs to /release/reasontype with server-transformed payload', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createReasonTypeApi({ name: 'Planned' })
      expect(Api.post).toHaveBeenCalledWith(
        '/release/reasontype',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
    })

    it('returns a client-transformed reason type', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createReasonTypeApi({ name: 'Planned' })
      expect(result._client).toBe(true)
    })
  })

  describe('removeReasonTypeApi', () => {
    it('DELETEs /release/reasontype/{id}', async () => {
      Api.delete.mockResolvedValueOnce({})
      await removeReasonTypeApi({ id: 9 })
      expect(Api.delete).toHaveBeenCalledWith('/release/reasontype/9', expect.any(Object))
    })
  })

  describe('updateReasonTypeApi', () => {
    it('PATCHes /release/reasontype/{id} with server-transformed payload', async () => {
      Api.patch.mockResolvedValueOnce({ id: 6 })
      await updateReasonTypeApi({ id: 6, name: 'Unplanned' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/release/reasontype/6',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
    })

    it('returns a client-transformed reason type', async () => {
      Api.patch.mockResolvedValueOnce({ id: 6 })
      const result = await updateReasonTypeApi({ id: 6 })
      expect(result._client).toBe(true)
    })
  })
})
