import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
  },
}))

vi.mock('@data/user-security', () => ({
  transformUserSecurity: vi.fn((data) => data),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

import api from '@api'
import { isLoggedIn } from '@utils/auth'
import { transformUserSecurity } from '@data/user-security'

describe('user-security-config/api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isLoggedIn.mockReturnValue(true)
    api.get.mockResolvedValue({})
  })

  describe('getUserSecurityApi', () => {
    it('calls GET /usersecurity endpoint when logged in', async () => {
      api.get.mockResolvedValueOnce({ lockUserAccount: false })
      const { getUserSecurityApi } = await import('../api.js')
      await getUserSecurityApi()
      expect(api.get).toHaveBeenCalledWith('/usersecurity')
    })

    it('calls GET /public/usersecurity endpoint when not logged in', async () => {
      isLoggedIn.mockReturnValue(false)
      api.get.mockResolvedValueOnce({ lockUserAccount: false })
      const { getUserSecurityApi } = await import('../api.js')
      await getUserSecurityApi()
      expect(api.get).toHaveBeenCalledWith('/public/usersecurity')
    })

    it('transforms response using transformUserSecurity', async () => {
      const rawData = { lockUserAccount: true, loginAttempts: 3 }
      api.get.mockResolvedValueOnce(rawData)
      transformUserSecurity.mockReturnValueOnce({ ...rawData, transformed: true })
      const { getUserSecurityApi } = await import('../api.js')
      const result = await getUserSecurityApi()
      expect(transformUserSecurity).toHaveBeenCalledWith(rawData)
      expect(result.transformed).toBe(true)
    })

    it('returns transformed data', async () => {
      const mockData = { lockUserAccount: false, enableCaptcha: true }
      api.get.mockResolvedValueOnce(mockData)
      transformUserSecurity.mockReturnValueOnce(mockData)
      const { getUserSecurityApi } = await import('../api.js')
      const result = await getUserSecurityApi()
      expect(result).toEqual(mockData)
    })
  })
})
