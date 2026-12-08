import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@data/location', () => ({
  transformLocation: vi.fn((l) => l),
  transformLocationRecursive: vi.fn((l) => l),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => q),
  buildNameFilterQuery: vi.fn((name) => ({ field: 'name', value: name })),
}))

import { getLocationsApi, searchLocationsApi } from '../api.js'

describe('Location API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getLocationsApi', () => {
    it('calls GET to /location when logged in', async () => {
      Api.get.mockResolvedValueOnce([])
      await getLocationsApi()
      expect(Api.get).toHaveBeenCalledWith('/location', expect.any(Object))
    })

    it('calls GET to /public/location when not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      Api.get.mockResolvedValueOnce([])
      await getLocationsApi()
      expect(Api.get).toHaveBeenCalledWith('/public/location', expect.any(Object))
    })

    it('calls with notify false', async () => {
      Api.get.mockResolvedValueOnce([])
      await getLocationsApi()
      expect(Api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ notify: false })
      )
    })

    it('does not include archived param by default', async () => {
      Api.get.mockResolvedValueOnce([])
      await getLocationsApi()
      const callArgs = Api.get.mock.calls[0][1]
      expect(callArgs.params).not.toHaveProperty('archived')
    })

    it('includes archived param when archived is true', async () => {
      Api.get.mockResolvedValueOnce([])
      await getLocationsApi(true)
      expect(Api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ params: expect.objectContaining({ archived: true }) })
      )
    })

    it('passes through transformLocationRecursive', async () => {
      const { transformLocationRecursive } = await import('@data/location')
      Api.get.mockResolvedValueOnce([{ node: { objOrder: 1 } }])
      await getLocationsApi()
      expect(transformLocationRecursive).toHaveBeenCalled()
    })

    it('accepts and forwards extra params', async () => {
      Api.get.mockResolvedValueOnce([])
      await getLocationsApi(false, { customParam: true })
      expect(Api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ params: expect.objectContaining({ customParam: true }) })
      )
    })
  })

  describe('searchLocationsApi', () => {
    it('calls POST to /location/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchLocationsApi({})
      expect(Api.post).toHaveBeenCalledWith(
        '/location/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('calls POST to /public/location/search/byqual when isPublic is true', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchLocationsApi({ isPublic: true })
      expect(Api.post).toHaveBeenCalledWith(
        '/public/location/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('defaults size to 1000 and offset to 0', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchLocationsApi({})
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ size: 1000, offset: 0 }),
        })
      )
    })

    it('uses provided limit and offset', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchLocationsApi({}, 10, 20)
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ size: 10, offset: 20 }),
        })
      )
    })

    it('returns items and total', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, name: 'New York', objOrder: 1 }],
        totalCount: 1,
      })
      const result = await searchLocationsApi({})
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('includes name qualification when name is provided', async () => {
      const { buildNameFilterQuery } = await import('@data/qualification')
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchLocationsApi({ name: 'Tokyo' })
      expect(buildNameFilterQuery).toHaveBeenCalledWith('Tokyo')
    })
  })
})
