import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

const { mockIsPortalLogin } = vi.hoisted(() => ({
  mockIsPortalLogin: vi.fn(() => false),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: mockIsPortalLogin,
}))

vi.mock('@data/currency', () => ({
  transformCurrency: vi.fn((c) => c),
}))

import { fetchCurrencyApi, fetchAllCurrencyApi } from '../api.js'

describe('Currency API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('fetchCurrencyApi', () => {
    it('calls GET /public/currency/enabled', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [] })
      await fetchCurrencyApi()
      expect(Api.get).toHaveBeenCalledWith(
        '/public/currency/enabled',
        {},
        expect.objectContaining({ notify: false })
      )
    })

    it('calls GET /cportal/currency/enabled on the support portal', async () => {
      mockIsPortalLogin.mockReturnValueOnce(true)
      Api.get.mockResolvedValueOnce({ objectList: [] })
      await fetchCurrencyApi()
      expect(Api.get).toHaveBeenCalledWith(
        '/cportal/currency/enabled',
        {},
        expect.objectContaining({ notify: false })
      )
    })

    it('returns transformed items from objectList', async () => {
      Api.get.mockResolvedValueOnce({
        objectList: [
          { id: 1, name: 'USD' },
          { id: 2, name: 'EUR' },
        ],
      })
      const result = await fetchCurrencyApi()
      expect(result).toHaveLength(2)
    })

    it('returns empty array when objectList is missing', async () => {
      Api.get.mockResolvedValueOnce({})
      const result = await fetchCurrencyApi()
      expect(result).toEqual([])
    })
  })

  describe('fetchAllCurrencyApi', () => {
    it('calls GET /public/currency', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [] })
      await fetchAllCurrencyApi()
      expect(Api.get).toHaveBeenCalledWith(
        '/public/currency',
        {},
        expect.objectContaining({ notify: false })
      )
    })

    it('calls GET /cportal/currency on the support portal', async () => {
      mockIsPortalLogin.mockReturnValueOnce(true)
      Api.get.mockResolvedValueOnce({ objectList: [] })
      await fetchAllCurrencyApi()
      expect(Api.get).toHaveBeenCalledWith(
        '/cportal/currency',
        {},
        expect.objectContaining({ notify: false })
      )
    })

    it('returns transformed items from objectList', async () => {
      Api.get.mockResolvedValueOnce({
        objectList: [{ id: 1, name: 'USD' }],
      })
      const result = await fetchAllCurrencyApi()
      expect(result).toHaveLength(1)
    })
  })
})
