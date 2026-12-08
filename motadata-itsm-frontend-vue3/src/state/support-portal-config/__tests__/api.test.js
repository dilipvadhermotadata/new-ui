import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
  },
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@data/it-infrastructure', () => ({
  transformSupportPortalConfig: vi.fn((data) => data),
}))

import api from '@api'
import { isLoggedIn, isPortalLogin } from '@utils/auth'
import { transformSupportPortalConfig } from '@data/it-infrastructure'
// Real crypto (not mocked) so the EncryptedRest tests exercise the actual decrypt path
import { getEncryptedPassword } from '@utils/password'

const encryptedRest = (obj) => ({ data: getEncryptedPassword(JSON.stringify(obj)) })

describe('support-portal-config/api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isLoggedIn.mockReturnValue(true)
    isPortalLogin.mockReturnValue(false)
    api.get.mockResolvedValue({})
  })

  describe('getSupportPortalConfigApi', () => {
    it('calls /supportPortalConfig endpoint when logged in', async () => {
      api.get.mockResolvedValueOnce({ allowSelfRegistration: false })
      const { getSupportPortalConfigApi } = await import('../api.js')
      await getSupportPortalConfigApi()
      expect(api.get).toHaveBeenCalledWith('/supportPortalConfig', expect.any(Object))
    })

    it('calls /public/supportPortalConfig endpoint when not logged in', async () => {
      isLoggedIn.mockReturnValue(false)
      api.get.mockResolvedValueOnce({ allowSelfRegistration: true })
      const { getSupportPortalConfigApi } = await import('../api.js')
      await getSupportPortalConfigApi()
      expect(api.get).toHaveBeenCalledWith('/public/supportPortalConfig', expect.any(Object))
    })

    it('calls /public/supportPortalConfig for a guest on the support portal', async () => {
      isLoggedIn.mockReturnValue(false)
      isPortalLogin.mockReturnValue(true)
      const { getSupportPortalConfigApi } = await import('../api.js')
      await getSupportPortalConfigApi()
      expect(api.get).toHaveBeenCalledWith('/public/supportPortalConfig', expect.any(Object))
    })

    it('calls the /cportal twin for a logged-in support portal user', async () => {
      isPortalLogin.mockReturnValue(true)
      const { getSupportPortalConfigApi } = await import('../api.js')
      await getSupportPortalConfigApi()
      expect(api.get).toHaveBeenCalledWith('/cportal/supportPortalConfig', expect.any(Object))
    })

    it('transforms response using transformSupportPortalConfig', async () => {
      const rawData = { allowSelfRegistration: true, allowGuestToReportRequest: false }
      api.get.mockResolvedValueOnce(rawData)
      transformSupportPortalConfig.mockReturnValueOnce({ ...rawData, transformed: true })
      const { getSupportPortalConfigApi } = await import('../api.js')
      const result = await getSupportPortalConfigApi()
      expect(transformSupportPortalConfig).toHaveBeenCalledWith(rawData)
      expect(result.transformed).toBe(true)
    })

    it('passes params to the GET request', async () => {
      api.get.mockResolvedValueOnce({})
      const { getSupportPortalConfigApi } = await import('../api.js')
      await getSupportPortalConfigApi({ mspId: 3 })
      expect(api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ params: { mspId: 3 } })
      )
    })

    it('returns transformed data', async () => {
      const mockData = { allowSelfRegistration: true }
      api.get.mockResolvedValueOnce(mockData)
      transformSupportPortalConfig.mockReturnValueOnce(mockData)
      const { getSupportPortalConfigApi } = await import('../api.js')
      const result = await getSupportPortalConfigApi()
      expect(result).toEqual(mockData)
    })
  })

  describe('getSupportPortalConfigApi — EncryptedRest responses', () => {
    it('decrypts an EncryptedRest payload before transforming', async () => {
      const rest = {
        id: 1,
        allowGuestToReportRequest: true,
        allowRequesterToAccessKB: true,
        requestAccessScopes: ['my_requests'],
      }
      api.get.mockResolvedValueOnce(encryptedRest(rest))
      const { getSupportPortalConfigApi } = await import('../api.js')
      await getSupportPortalConfigApi()
      expect(transformSupportPortalConfig).toHaveBeenCalledWith(rest)
    })

    it('decrypts the public (guest) EncryptedRest payload', async () => {
      isLoggedIn.mockReturnValue(false)
      const rest = { allowSelfRegistration: false, selfServiceSetting: true }
      api.get.mockResolvedValueOnce(encryptedRest(rest))
      const { getSupportPortalConfigApi } = await import('../api.js')
      await getSupportPortalConfigApi()
      expect(api.get).toHaveBeenCalledWith('/public/supportPortalConfig', expect.any(Object))
      expect(transformSupportPortalConfig).toHaveBeenCalledWith(rest)
    })

    it('still accepts a plain (unencrypted) response', async () => {
      const rest = { allowSelfRegistration: true }
      api.get.mockResolvedValueOnce(rest)
      const { getSupportPortalConfigApi } = await import('../api.js')
      await getSupportPortalConfigApi()
      expect(transformSupportPortalConfig).toHaveBeenCalledWith(rest)
    })
  })
})
