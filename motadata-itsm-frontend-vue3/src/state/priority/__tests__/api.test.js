import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@data/priority', () => ({
  transformPriority: vi.fn((p) => p),
}))

import { fetchPrioritiesApi, getPrioritiesApi } from '../api.js'

describe('Priority API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('fetchPrioritiesApi', () => {
    it('calls GET /priority/list with loader and notify false', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [{ id: 1, objOrder: 1 }] })
      await fetchPrioritiesApi()
      expect(Api.get).toHaveBeenCalledWith(
        '/priority/list',
        expect.objectContaining({ loader: false, notify: false })
      )
    })

    it('uses /public prefix when not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      Api.get.mockResolvedValueOnce({ objectList: [] })
      await fetchPrioritiesApi()
      expect(Api.get).toHaveBeenCalledWith('/public/priority/list', expect.any(Object))
    })

    it('sorts returned items by objOrder', async () => {
      Api.get.mockResolvedValueOnce({
        objectList: [
          { id: 3, objOrder: 3 },
          { id: 1, objOrder: 1 },
          { id: 2, objOrder: 2 },
        ],
      })
      const result = await fetchPrioritiesApi()
      expect(result[0].objOrder).toBe(1)
      expect(result[1].objOrder).toBe(2)
      expect(result[2].objOrder).toBe(3)
    })

    it('calls transformPriority for each item', async () => {
      const { transformPriority } = await import('@data/priority')
      Api.get.mockResolvedValueOnce({
        objectList: [
          { id: 1, objOrder: 1 },
          { id: 2, objOrder: 2 },
        ],
      })
      await fetchPrioritiesApi()
      expect(transformPriority).toHaveBeenCalledTimes(2)
    })

    it('returns empty array on error', async () => {
      Api.get.mockRejectedValueOnce(new Error('Network error'))
      const result = await fetchPrioritiesApi()
      expect(result).toEqual([])
    })

    it('passes params to the API call', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [] })
      await fetchPrioritiesApi({ someParam: 'value' })
      expect(Api.get).toHaveBeenCalledWith(
        '/priority/list',
        expect.objectContaining({ params: { someParam: 'value' } })
      )
    })
  })

  describe('getPrioritiesApi', () => {
    it('calls POST /priority/search/byqual with empty body', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getPrioritiesApi()
      expect(Api.post).toHaveBeenCalledWith('/priority/search/byqual', {}, expect.any(Object))
    })

    it('keeps the admin path when not logged in, since there is no /public search', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getPrioritiesApi()
      expect(Api.post).toHaveBeenCalledWith('/priority/search/byqual', {}, expect.any(Object))
    })

    it('sorts returned items by objOrder', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [
          { id: 2, objOrder: 2 },
          { id: 1, objOrder: 1 },
        ],
      })
      const result = await getPrioritiesApi()
      expect(result[0].objOrder).toBe(1)
      expect(result[1].objOrder).toBe(2)
    })

    it('calls transformPriority for each item', async () => {
      const { transformPriority } = await import('@data/priority')
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, objOrder: 1 }],
      })
      await getPrioritiesApi()
      expect(transformPriority).toHaveBeenCalledTimes(1)
    })

    it('returns empty array on error', async () => {
      Api.post.mockRejectedValueOnce(new Error('Network error'))
      const result = await getPrioritiesApi()
      expect(result).toEqual([])
    })

    it('passes params to the API call', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getPrioritiesApi({ filter: 'active' })
      expect(Api.post).toHaveBeenCalledWith(
        '/priority/search/byqual',
        {},
        expect.objectContaining({ params: { filter: 'active' } })
      )
    })
  })
})

describe('getPrioritiesApi on the support portal', () => {
  it('keeps the admin path, since there is no /cportal search', async () => {
    const { isPortalLogin } = await import('@utils/auth')
    isPortalLogin.mockReturnValueOnce(true)
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getPrioritiesApi({})
    expect(Api.post).toHaveBeenCalledWith(
      '/priority/search/byqual',
      expect.anything(),
      expect.anything()
    )
  })
})
