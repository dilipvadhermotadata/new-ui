import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
}))

// Mock moment to avoid toMomentFormatString / toJDFString issues
vi.mock('moment', () => {
  const momentInstance = () => ({
    toMomentFormatString: vi.fn((fmt) => fmt),
    toJDFString: vi.fn((fmt) => fmt),
  })
  momentInstance.unix = vi.fn(() => ({ diff: vi.fn(() => 30), isSameOrAfter: vi.fn(() => false) }))
  return { default: momentInstance }
})

import { getOrganizationApi, updateOrganizationApi, getReleaseVersionApi } from '../api.js'

describe('Organization API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getOrganizationApi', () => {
    const mockOrgResponse = {
      id: 1,
      name: 'Test Corp',
      timezone: 'UTC',
      email: 'admin@test.com',
      contactNumber: '123456',
      agentActivationCode: 'ABC123',
      defaultLanguage: 'en_US',
      mobileAgentActivationCode: 'MOB123',
      multiTenantEnabled: false,
      multiTenantEnvironment: false,
      enabledCurrencyFormat: true,
      productSetupDone: true,
      currencyIds: [1, 2],
    }

    it('calls GET to /organization when logged in', async () => {
      Api.get.mockResolvedValueOnce(mockOrgResponse)
      await getOrganizationApi()
      expect(Api.get).toHaveBeenCalledWith('/organization', expect.any(Object))
    })

    it('calls GET to /public/organization when not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      Api.get.mockResolvedValueOnce(mockOrgResponse)
      await getOrganizationApi()
      expect(Api.get).toHaveBeenCalledWith('/public/organization', expect.any(Object))
    })

    it('returns transformed organization data', async () => {
      Api.get.mockResolvedValueOnce(mockOrgResponse)
      const result = await getOrganizationApi()
      expect(result.id).toBe(1)
      expect(result.name).toBe('Test Corp')
      expect(result.timezone).toBe('UTC')
    })

    it('returns email and contactNumber', async () => {
      Api.get.mockResolvedValueOnce(mockOrgResponse)
      const result = await getOrganizationApi()
      expect(result.email).toBe('admin@test.com')
      expect(result.contactNumber).toBe('123456')
    })

    it('returns multiTenantEnabled', async () => {
      Api.get.mockResolvedValueOnce({ ...mockOrgResponse, multiTenantEnabled: true })
      const result = await getOrganizationApi()
      expect(result.multiTenantEnabled).toBe(true)
    })

    it('passes params to the API call', async () => {
      Api.get.mockResolvedValueOnce(mockOrgResponse)
      await getOrganizationApi({ section: 'general' })
      expect(Api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ params: { section: 'general' } })
      )
    })
  })

  describe('updateOrganizationApi', () => {
    const mockPayload = {
      id: 1,
      name: 'Updated Corp',
      timezone: 'America/New_York',
      email: 'new@test.com',
      contactNumber: '789',
      agentActivationCode: 'ABC',
      defaultLanguage: 'en_US',
      mobileAgentActivationCode: 'MOB',
      multiTenantEnvironment: false,
      enabledCurrencyFormat: true,
      productSetupDone: true,
    }

    it('calls PATCH to /organization', async () => {
      Api.patch.mockResolvedValueOnce(mockPayload)
      await updateOrganizationApi(mockPayload)
      expect(Api.patch).toHaveBeenCalledWith(
        '/organization',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('includes a success message option', async () => {
      Api.patch.mockResolvedValueOnce(mockPayload)
      await updateOrganizationApi(mockPayload)
      expect(Api.patch).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('returns transformed organization data', async () => {
      Api.patch.mockResolvedValueOnce({ ...mockPayload, name: 'Updated Corp' })
      const result = await updateOrganizationApi(mockPayload)
      expect(result.name).toBe('Updated Corp')
    })
  })

  describe('getReleaseVersionApi', () => {
    it('calls GET to /myuser/version', async () => {
      Api.get.mockResolvedValueOnce([])
      await getReleaseVersionApi()
      expect(Api.get).toHaveBeenCalledWith('/myuser/version')
    })

    it('transforms version array to a key-value object', async () => {
      Api.get.mockResolvedValueOnce([
        { key: 'build', value: '10.0.1' },
        { key: 'release', value: '10.0' },
      ])
      const result = await getReleaseVersionApi()
      expect(result).toEqual({ build: '10.0.1', release: '10.0' })
    })

    it('returns empty object for empty response', async () => {
      Api.get.mockResolvedValueOnce([])
      const result = await getReleaseVersionApi()
      expect(result).toEqual({})
    })
  })
})
