import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@data/source', () => ({
  transformSource: vi.fn((p) => p),
}))

import { fetchSourceApi, getSourceApi } from '../api.js'

describe('Source API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('fetchSourceApi', () => {
    it('calls GET /source/list with notify false', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [] })
      await fetchSourceApi()
      expect(Api.get).toHaveBeenCalledWith(
        '/source/list',
        expect.objectContaining({ notify: false })
      )
    })

    it('uses /public prefix when not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      Api.get.mockResolvedValueOnce({ objectList: [] })
      await fetchSourceApi()
      expect(Api.get).toHaveBeenCalledWith('/public/source/list', expect.any(Object))
    })

    it('sorts returned items by objOrder', async () => {
      Api.get.mockResolvedValueOnce({
        objectList: [
          { id: 3, objOrder: 3 },
          { id: 1, objOrder: 1 },
          { id: 2, objOrder: 2 },
        ],
      })
      const result = await fetchSourceApi()
      expect(result[0].objOrder).toBe(1)
      expect(result[1].objOrder).toBe(2)
      expect(result[2].objOrder).toBe(3)
    })

    it('calls transformSource for each item', async () => {
      const { transformSource } = await import('@data/source')
      Api.get.mockResolvedValueOnce({
        objectList: [
          { id: 1, objOrder: 1 },
          { id: 2, objOrder: 2 },
        ],
      })
      await fetchSourceApi()
      expect(transformSource).toHaveBeenCalledTimes(2)
    })

    it('handles missing objectList with empty array fallback', async () => {
      Api.get.mockResolvedValueOnce({})
      const result = await fetchSourceApi()
      expect(result).toEqual([])
    })

    it('accepts default empty params object', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [] })
      await expect(fetchSourceApi()).resolves.toBeDefined()
    })

    it('passes custom params to the API call', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [] })
      await fetchSourceApi({ archived: false })
      expect(Api.get).toHaveBeenCalledWith(
        '/source/list',
        expect.objectContaining({
          params: expect.objectContaining({ archived: false }),
        })
      )
    })

    it('propagates errors (no try/catch in source)', async () => {
      Api.get.mockRejectedValueOnce(new Error('Network error'))
      await expect(fetchSourceApi()).rejects.toThrow('Network error')
    })
  })

  describe('getSourceApi', () => {
    it('calls POST /source/search/byqual with empty body', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getSourceApi()
      expect(Api.post).toHaveBeenCalledWith('/source/search/byqual', {}, expect.any(Object))
    })

    it('uses /public prefix when not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getSourceApi()
      expect(Api.post).toHaveBeenCalledWith('/public/source/search/byqual', {}, expect.any(Object))
    })

    it('includes default offset and size in params', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getSourceApi()
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 1000 }),
        })
      )
    })

    it('sorts returned items by objOrder', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [
          { id: 2, objOrder: 2 },
          { id: 1, objOrder: 1 },
        ],
      })
      const result = await getSourceApi()
      expect(result[0].objOrder).toBe(1)
      expect(result[1].objOrder).toBe(2)
    })

    it('calls transformSource for each item', async () => {
      const { transformSource } = await import('@data/source')
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, objOrder: 1 }],
      })
      await getSourceApi()
      expect(transformSource).toHaveBeenCalledTimes(1)
    })

    it('handles missing objectList with empty array fallback', async () => {
      Api.post.mockResolvedValueOnce({})
      const result = await getSourceApi()
      expect(result).toEqual([])
    })

    it('allows custom params to override defaults', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getSourceApi({ size: 50 })
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({
          params: expect.objectContaining({ size: 50 }),
        })
      )
    })

    it('propagates errors (no try/catch in source)', async () => {
      Api.post.mockRejectedValueOnce(new Error('Network error'))
      await expect(getSourceApi()).rejects.toThrow('Network error')
    })
  })
})
