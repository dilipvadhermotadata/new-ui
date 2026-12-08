import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

import { getLicenseInformationApi } from '../api.js'

describe('License API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getLicenseInformationApi', () => {
    const baseResponse = {
      codes: [],
      status: 'active',
      licenseType: 'standard',
      technicianCount: 10,
      otherAssetCount: 100,
      hwAssetCount: 50,
      appVersion: '10.0',
      usedItAssets: 5,
      usedNonItAssets: 2,
      expiryDate: 1700000000000,
      planName: 'enterprise',
      noOfTenant: 1,
      ownerName: 'Test Corp',
      issueDate: 1600000000000,
      userLicenseType: 'named',
      endpointScopeCount: 0,
      usedEndpointScope: 0,
      assignedHwAssetCount: 3,
      assignedOtherAssetCount: 1,
      assignedEndpointScopeCount: 0,
      assignedCiCount: 0,
      noOfUsedTenant: 1,
      defaultTenant: true,
      mspEnabled: false,
      mspPortal: false,
      envType: 'on-premise',
      aiEnabled: true,
      noOfConcurrentRDPSessions: 5,
      ciCount: 0,
      usedCi: 0,
      projectRequesterCount: 0,
      usedProjectRequesterCount: 0,
      namedTechnicianCount: 10,
      concurrentTechnicianCount: 0,
      usedTechnicianCount: 3,
      usedConcurrentTechnicianCount: 0,
      maxConcurrentTechnicianCount: 0,
      assignedNamedTechnicianCount: 5,
      assignedConcurrentTechnicianCount: 0,
    }

    it('calls GET to /tenant/licenseCode when logged in', async () => {
      Api.get.mockResolvedValueOnce(baseResponse)
      await getLicenseInformationApi()
      expect(Api.get).toHaveBeenCalledWith('/tenant/licenseCode', expect.any(Object))
    })

    it('calls GET to /public/tenant/licenseCode when not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      Api.get.mockResolvedValueOnce(baseResponse)
      await getLicenseInformationApi()
      expect(Api.get).toHaveBeenCalledWith('/public/tenant/licenseCode', expect.any(Object))
    })

    it('calls with notify false', async () => {
      Api.get.mockResolvedValueOnce(baseResponse)
      await getLicenseInformationApi()
      expect(Api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ notify: false })
      )
    })

    it('returns trial: true when licenseType is trial', async () => {
      Api.get.mockResolvedValueOnce({ ...baseResponse, licenseType: 'trial' })
      const result = await getLicenseInformationApi()
      expect(result.trial).toBe(true)
    })

    it('returns trial: false when licenseType is not trial', async () => {
      Api.get.mockResolvedValueOnce(baseResponse)
      const result = await getLicenseInformationApi()
      expect(result.trial).toBe(false)
    })

    it('returns the status field from response', async () => {
      Api.get.mockResolvedValueOnce({ ...baseResponse, status: 'suspended' })
      const result = await getLicenseInformationApi()
      expect(result.status).toBe('suspended')
    })

    it('returns availableModules as an array', async () => {
      Api.get.mockResolvedValueOnce(baseResponse)
      const result = await getLicenseInformationApi()
      expect(Array.isArray(result.availableModules)).toBe(true)
    })

    it('maps license codes to module names', async () => {
      // Code 100 = request module
      Api.get.mockResolvedValueOnce({ ...baseResponse, codes: [100] })
      const result = await getLicenseInformationApi()
      expect(result.availableModules).toContain('request')
    })

    it('adds task module when request module is available (code 100)', async () => {
      Api.get.mockResolvedValueOnce({ ...baseResponse, codes: [100] })
      const result = await getLicenseInformationApi()
      expect(result.availableModules).toContain('task')
    })

    it('adds product and vendor when asset module is available (code 500)', async () => {
      Api.get.mockResolvedValueOnce({ ...baseResponse, codes: [500] })
      const result = await getLicenseInformationApi()
      expect(result.availableModules).toContain('product')
      expect(result.availableModules).toContain('vendor')
    })

    it('returns mspEnabled from response', async () => {
      Api.get.mockResolvedValueOnce({ ...baseResponse, mspEnabled: true })
      const result = await getLicenseInformationApi()
      expect(result.mspEnabled).toBe(true)
    })

    it('returns aiEnabled from response', async () => {
      Api.get.mockResolvedValueOnce({ ...baseResponse, aiEnabled: false })
      const result = await getLicenseInformationApi()
      expect(result.aiEnabled).toBe(false)
    })

    it('returns expiresAt mapped from expiryDate', async () => {
      const expiryDate = 1700000000000
      Api.get.mockResolvedValueOnce({ ...baseResponse, expiryDate })
      const result = await getLicenseInformationApi()
      expect(result.expiresAt).toBe(expiryDate)
    })

    it('returns allowedTechnicians from technicianCount', async () => {
      Api.get.mockResolvedValueOnce({ ...baseResponse, technicianCount: 25 })
      const result = await getLicenseInformationApi()
      expect(result.allowedTechnicians).toBe(25)
    })

    it('returns environmentType from envType', async () => {
      Api.get.mockResolvedValueOnce({ ...baseResponse, envType: 'aws-saas' })
      const result = await getLicenseInformationApi()
      expect(result.environmentType).toBe('aws-saas')
    })
  })
})
