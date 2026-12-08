import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@data/impact', () => ({
  transformImpact: vi.fn((p) => p),
}))

import { fetchImpactsApi, getImpactsApi } from '../api.js'

describe('Impact API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('fetchImpactsApi', () => {
    it('calls GET /impact/list with notify false', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [{ id: 1, objOrder: 1 }] })
      await fetchImpactsApi()
      expect(Api.get).toHaveBeenCalledWith(
        '/impact/list',
        expect.objectContaining({ notify: false })
      )
    })

    it('uses /public prefix when not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      Api.get.mockResolvedValueOnce({ objectList: [] })
      await fetchImpactsApi()
      expect(Api.get).toHaveBeenCalledWith('/public/impact/list', expect.any(Object))
    })

    it('sorts returned items by objOrder', async () => {
      Api.get.mockResolvedValueOnce({
        objectList: [
          { id: 3, objOrder: 3 },
          { id: 1, objOrder: 1 },
          { id: 2, objOrder: 2 },
        ],
      })
      const result = await fetchImpactsApi()
      expect(result[0].objOrder).toBe(1)
      expect(result[1].objOrder).toBe(2)
      expect(result[2].objOrder).toBe(3)
    })

    it('calls transformImpact for each item', async () => {
      const { transformImpact } = await import('@data/impact')
      Api.get.mockResolvedValueOnce({
        objectList: [
          { id: 1, objOrder: 1 },
          { id: 2, objOrder: 2 },
        ],
      })
      await fetchImpactsApi()
      expect(transformImpact).toHaveBeenCalledTimes(2)
    })

    it('handles missing objectList with empty array fallback', async () => {
      Api.get.mockResolvedValueOnce({})
      const result = await fetchImpactsApi()
      expect(result).toEqual([])
    })

    it('passes params to the API call', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [] })
      await fetchImpactsApi({ someParam: 'value' })
      expect(Api.get).toHaveBeenCalledWith(
        '/impact/list',
        expect.objectContaining({ params: { someParam: 'value' } })
      )
    })

    it('propagates errors (no try/catch in source)', async () => {
      Api.get.mockRejectedValueOnce(new Error('Network error'))
      await expect(fetchImpactsApi()).rejects.toThrow('Network error')
    })
  })

  describe('getImpactsApi', () => {
    it('calls POST /impact/search/byqual with empty body', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getImpactsApi()
      expect(Api.post).toHaveBeenCalledWith('/impact/search/byqual', {}, expect.any(Object))
    })

    it('keeps the admin path when not logged in, since there is no /public search', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getImpactsApi()
      expect(Api.post).toHaveBeenCalledWith('/impact/search/byqual', {}, expect.any(Object))
    })

    it('sorts returned items by objOrder', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [
          { id: 2, objOrder: 2 },
          { id: 1, objOrder: 1 },
        ],
      })
      const result = await getImpactsApi()
      expect(result[0].objOrder).toBe(1)
      expect(result[1].objOrder).toBe(2)
    })

    it('calls transformImpact for each item', async () => {
      const { transformImpact } = await import('@data/impact')
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, objOrder: 1 }],
      })
      await getImpactsApi()
      expect(transformImpact).toHaveBeenCalledTimes(1)
    })

    it('handles missing objectList with empty array fallback', async () => {
      Api.post.mockResolvedValueOnce({})
      const result = await getImpactsApi()
      expect(result).toEqual([])
    })

    it('propagates errors (no try/catch in source)', async () => {
      Api.post.mockRejectedValueOnce(new Error('Network error'))
      await expect(getImpactsApi()).rejects.toThrow('Network error')
    })
  })
})
