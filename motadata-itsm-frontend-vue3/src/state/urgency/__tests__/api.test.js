import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@data/urgency', () => ({
  transformUrgency: vi.fn((p) => p),
}))

import { getUrgenciesApi } from '../api.js'

describe('Urgency API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getUrgenciesApi', () => {
    it('calls POST /urgency/search/byqual with empty body', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getUrgenciesApi()
      expect(Api.post).toHaveBeenCalledWith('/urgency/search/byqual', {}, expect.any(Object))
    })

    it('uses /public prefix when not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getUrgenciesApi()
      expect(Api.post).toHaveBeenCalledWith('/public/urgency/search/byqual', {}, expect.any(Object))
    })

    it('calls with notify false', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getUrgenciesApi()
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({ notify: false })
      )
    })

    it('sorts returned items by objOrder', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [
          { id: 3, objOrder: 3 },
          { id: 1, objOrder: 1 },
          { id: 2, objOrder: 2 },
        ],
      })
      const result = await getUrgenciesApi()
      expect(result[0].objOrder).toBe(1)
      expect(result[1].objOrder).toBe(2)
      expect(result[2].objOrder).toBe(3)
    })

    it('calls transformUrgency for each item', async () => {
      const { transformUrgency } = await import('@data/urgency')
      Api.post.mockResolvedValueOnce({
        objectList: [
          { id: 1, objOrder: 1 },
          { id: 2, objOrder: 2 },
        ],
      })
      await getUrgenciesApi()
      expect(transformUrgency).toHaveBeenCalledTimes(2)
    })

    it('handles missing objectList with empty array fallback', async () => {
      Api.post.mockResolvedValueOnce({})
      const result = await getUrgenciesApi()
      expect(result).toEqual([])
    })

    it('passes params to the API call', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getUrgenciesApi({ filter: 'active' })
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({ params: { filter: 'active' } })
      )
    })

    it('propagates errors (no try/catch in source)', async () => {
      Api.post.mockRejectedValueOnce(new Error('Network error'))
      await expect(getUrgenciesApi()).rejects.toThrow('Network error')
    })
  })
})
