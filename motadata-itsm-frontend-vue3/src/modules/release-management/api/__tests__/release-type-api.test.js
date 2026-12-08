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

vi.mock('@/data/release-type', () => ({
  transformReleaseType: vi.fn((d) => ({ ...d, _client: true })),
  transformReleaseTypeForServer: vi.fn((d) => ({ ...d, _server: true })),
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
  getReleaseTypesApi,
  createReleaseTypeApi,
  removeReleaseTypeApi,
  updateReleaseTypeApi,
} from '../release-type-api'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

describe('api/release-type-api.js', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('getReleaseTypesApi', () => {
    it('POSTs to /release/releasetype/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getReleaseTypesApi({})
      expect(Api.post).toHaveBeenCalledWith(
        '/release/releasetype/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('sends size and offset as query params', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getReleaseTypesApi({}, 25, 50)
      const opts = Api.post.mock.calls[0][2]
      expect(opts.params.size).toBe(25)
      expect(opts.params.offset).toBe(50)
    })

    it('defaults size to 1000 when pageSize is undefined', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getReleaseTypesApi({}, undefined, 0)
      expect(Api.post.mock.calls[0][2].params.size).toBe(1000)
    })

    it('spreads extra params into query params', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getReleaseTypesApi({}, 10, 0, { active: true })
      expect(Api.post.mock.calls[0][2].params.active).toBe(true)
    })

    it('includes qualDetails when filter.name is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getReleaseTypesApi({ name: 'Standard' })
      expect(Api.post.mock.calls[0][1].qualDetails).toBeDefined()
    })

    it('includes qualDetails when filter.selectedName is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getReleaseTypesApi({ selectedName: 'Emergency' })
      expect(Api.post.mock.calls[0][1].qualDetails).toBeDefined()
    })

    it('omits qualDetails when filter has no name/selectedName/quals', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getReleaseTypesApi({})
      expect(Api.post.mock.calls[0][1].qualDetails).toBeUndefined()
    })

    it('returns transformed items and total', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 2 }], totalCount: 1 })
      const result = await getReleaseTypesApi({})
      expect(result.items[0]._client).toBe(true)
      expect(result.total).toBe(1)
    })

    it('handles null objectList gracefully', async () => {
      Api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getReleaseTypesApi({})
      expect(result.items).toHaveLength(0)
    })
  })

  describe('createReleaseTypeApi', () => {
    it('POSTs to /release/releasetype with server-transformed payload', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createReleaseTypeApi({ name: 'Standard' })
      expect(Api.post).toHaveBeenCalledWith(
        '/release/releasetype',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
    })

    it('returns a client-transformed release type', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createReleaseTypeApi({ name: 'Standard' })
      expect(result._client).toBe(true)
    })
  })

  describe('removeReleaseTypeApi', () => {
    it('DELETEs /release/releasetype/{id}', async () => {
      Api.delete.mockResolvedValueOnce({})
      await removeReleaseTypeApi({ id: 7 })
      expect(Api.delete).toHaveBeenCalledWith('/release/releasetype/7', expect.any(Object))
    })
  })

  describe('updateReleaseTypeApi', () => {
    it('PATCHes /release/releasetype/{id} with server-transformed payload', async () => {
      Api.patch.mockResolvedValueOnce({ id: 4 })
      await updateReleaseTypeApi({ id: 4, name: 'Emergency' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/release/releasetype/4',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
    })

    it('returns a client-transformed release type', async () => {
      Api.patch.mockResolvedValueOnce({ id: 4 })
      const result = await updateReleaseTypeApi({ id: 4 })
      expect(result._client).toBe(true)
    })
  })
})
