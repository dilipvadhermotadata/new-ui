import { describe, it, expect, vi, beforeEach } from 'vitest'

const { mockIsLoggedIn } = vi.hoisted(() => ({
  mockIsLoggedIn: vi.fn(() => true),
}))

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

vi.mock('@/data/source', () => ({
  transformSource: vi.fn((d) => ({ ...d, _client: true })),
  transformSourceForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

vi.mock('@/utils/auth', () => ({
  isLoggedIn: mockIsLoggedIn,
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
}))

vi.mock('lodash/sortBy', () => ({
  default: vi.fn((arr) => arr),
}))

import Api from '@/api'
import {
  searchSourceApi,
  createSourcesApi,
  removeSourceApi,
  updateSourceApi,
  updateSourcesApi,
} from '../source-api'

describe('source-api.js', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('searchSourceApi', () => {
    it('POSTs to /source/search/byqual when logged in', async () => {
      mockIsLoggedIn.mockReturnValue(true)
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await searchSourceApi({})
      expect(Api.post.mock.calls[0][0]).toBe('/source/search/byqual')
    })

    it('POSTs to /public/source/search/byqual when not logged in', async () => {
      mockIsLoggedIn.mockReturnValue(false)
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await searchSourceApi({})
      expect(Api.post.mock.calls[0][0]).toBe('/public/source/search/byqual')
    })

    it('sends qualDetails when quals are provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await searchSourceApi({ quals: [{ field: 'x', val: 1 }] })
      expect(Api.post.mock.calls[0][1].qualDetails).toBeDefined()
    })

    it('sends empty body when quals are not provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await searchSourceApi({})
      expect(Api.post.mock.calls[0][1]).toEqual({})
    })

    it('spreads extra params into query params', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await searchSourceApi({}, { active: true })
      expect(Api.post.mock.calls[0][2].params.active).toBe(true)
    })

    it('returns transformed items sorted by objOrder', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }] })
      const result = await searchSourceApi({})
      expect(result[0]._client).toBe(true)
    })

    it('handles null objectList gracefully', async () => {
      Api.post.mockResolvedValueOnce({ objectList: null })
      const result = await searchSourceApi({})
      expect(result).toHaveLength(0)
    })
  })

  describe('createSourcesApi', () => {
    it('POSTs to source/bulk/create with array of server-transformed items', async () => {
      Api.post.mockResolvedValueOnce([{ id: 1 }])
      await createSourcesApi([{ name: 'Email' }])
      expect(Api.post).toHaveBeenCalledWith(
        'source/bulk/create',
        expect.arrayContaining([expect.objectContaining({ _server: true })]),
        expect.any(Object)
      )
    })

    it('returns array of client-transformed sources', async () => {
      Api.post.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      const result = await createSourcesApi([{ name: 'A' }, { name: 'B' }])
      expect(result.every((r) => r._client)).toBe(true)
    })

    it('handles empty array input', async () => {
      Api.post.mockResolvedValueOnce([])
      await createSourcesApi([])
      expect(Api.post.mock.calls[0][1]).toEqual([])
    })
  })

  describe('removeSourceApi', () => {
    it('DELETEs source/{id}', async () => {
      Api.delete.mockResolvedValueOnce({})
      await removeSourceApi({ id: 7 })
      expect(Api.delete).toHaveBeenCalledWith('source/7', expect.any(Object))
    })
  })

  describe('updateSourceApi', () => {
    it('PATCHes source/{id} with server-transformed payload', async () => {
      Api.patch.mockResolvedValueOnce({ id: 3 })
      await updateSourceApi({ id: 3, name: 'Web' })
      expect(Api.patch).toHaveBeenCalledWith(
        'source/3',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
    })

    it('returns client-transformed source', async () => {
      Api.patch.mockResolvedValueOnce({ id: 3 })
      const result = await updateSourceApi({ id: 3 })
      expect(result._client).toBe(true)
    })
  })

  describe('updateSourcesApi', () => {
    it('PATCHes source/bulk/update with id-keyed map', async () => {
      Api.patch.mockResolvedValueOnce({})
      await updateSourcesApi([
        { id: 1, name: 'Email' },
        { id: 2, name: 'Phone' },
      ])
      const payload = Api.patch.mock.calls[0][1]
      expect(payload[1]).toEqual({ name: 'Email', objOrder: 1 })
      expect(payload[2]).toEqual({ name: 'Phone', objOrder: 2 })
    })

    it('sends to source/bulk/update endpoint', async () => {
      Api.patch.mockResolvedValueOnce({})
      await updateSourcesApi([{ id: 1, name: 'Email' }])
      expect(Api.patch.mock.calls[0][0]).toBe('source/bulk/update')
    })
  })
})

describe('searchSourceApi on the support portal', () => {
  it('calls /cportal/source/search/byqual', async () => {
    const { isPortalLogin } = await import('@/utils/auth')
    mockIsLoggedIn.mockReturnValue(true)
    isPortalLogin.mockReturnValueOnce(true)
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await searchSourceApi({})
    expect(Api.post).toHaveBeenCalledWith(
      '/cportal/source/search/byqual',
      expect.anything(),
      expect.anything()
    )
  })
})
