import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))
import Api from '@api'

import { getBusinessServiceApi } from '../api.js'

describe('Business Service API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getBusinessServiceApi', () => {
    it('calls POST to /businessservice/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getBusinessServiceApi()
      expect(Api.post).toHaveBeenCalledWith(
        '/businessservice/search/byqual',
        {},
        expect.any(Object)
      )
    })

    it('calls with notify false', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getBusinessServiceApi()
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({ notify: false })
      )
    })

    it('uses default params offset 0 and size 1000', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getBusinessServiceApi()
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 1000 }),
        })
      )
    })

    it('includes archived param when archived is true', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getBusinessServiceApi(true)
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({
          params: expect.objectContaining({ archived: true }),
        })
      )
    })

    it('does not include archived param when false by default', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getBusinessServiceApi()
      const callParams = Api.post.mock.calls[0][2].params
      expect(callParams).not.toHaveProperty('archived')
    })

    it('transforms each service to have key, id, value, text, label', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [
          { id: 1, name: 'Email Service', removed: false },
          { id: 2, name: 'VPN Service', removed: true },
        ],
      })
      const result = await getBusinessServiceApi()
      expect(result[0]).toEqual({
        key: 1,
        id: 1,
        value: 1,
        text: 'Email Service',
        label: 'Email Service',
        archived: false,
      })
      expect(result[1]).toEqual({
        key: 2,
        id: 2,
        value: 2,
        text: 'VPN Service',
        label: 'VPN Service',
        archived: true,
      })
    })

    it('returns empty array when objectList is missing', async () => {
      Api.post.mockResolvedValueOnce({})
      const result = await getBusinessServiceApi()
      expect(result).toEqual([])
    })

    it('maps archived field from removed property', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 3, name: 'Test Service', removed: true }],
      })
      const result = await getBusinessServiceApi()
      expect(result[0].archived).toBe(true)
    })
  })
})
