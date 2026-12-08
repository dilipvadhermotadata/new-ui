import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getLicenseInformationApi: vi.fn().mockResolvedValue({
    trial: false,
    status: 'active',
    expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000, // 30 days from now
    availableModules: ['request', 'problem'],
    mspEnabled: false,
    aiEnabled: true,
    environmentType: 'on-premise',
    projectRequesterCount: 0,
    userLicenseType: 'named',
  }),
}))

import { useLicenseStore } from '../licenseStore.js'
import { getLicenseInformationApi } from '../api.js'

describe('useLicenseStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useLicenseStore()
  })

  describe('initial state', () => {
    it('initializes with empty license object', () => {
      expect(store.license).toEqual({})
    })
  })

  describe('getters', () => {
    describe('isTrial', () => {
      it('returns false for non-trial license', () => {
        store.license = { trial: false, status: 'active' }
        expect(store.isTrial).toBe(false)
      })

      it('returns true for trial license', () => {
        store.license = { trial: true, status: 'active' }
        expect(store.isTrial).toBe(true)
      })
    })

    describe('isSuspended', () => {
      it('returns false when status is active', () => {
        store.license = { status: 'active' }
        expect(store.isSuspended).toBe(false)
      })

      it('returns true when status is suspended', () => {
        store.license = { status: 'suspended' }
        expect(store.isSuspended).toBe(true)
      })

      it('returns true when status is expired', () => {
        store.license = { status: 'expired' }
        expect(store.isSuspended).toBe(true)
      })
    })

    describe('isLicenseExpiring', () => {
      it('returns false when more than 15 days remaining', () => {
        const thirtyDaysFromNow = Date.now() + 30 * 24 * 60 * 60 * 1000
        store.license = { trial: false, expiresAt: thirtyDaysFromNow }
        expect(store.isLicenseExpiring).toBe(false)
      })

      it('returns true when 10 days remaining (within 15 day window)', () => {
        const tenDaysFromNow = Date.now() + 10 * 24 * 60 * 60 * 1000
        store.license = { trial: false, expiresAt: tenDaysFromNow }
        expect(store.isLicenseExpiring).toBe(true)
      })

      it('returns true when exactly 15 days remaining', () => {
        // 15 days from now in ms + small buffer to avoid boundary issues
        const fifteenDaysFromNow = Date.now() + 15 * 24 * 60 * 60 * 1000 - 1000
        store.license = { trial: false, expiresAt: fifteenDaysFromNow }
        expect(store.isLicenseExpiring).toBe(true)
      })

      it('returns false for trial licenses regardless of expiry', () => {
        const twoDaysFromNow = Date.now() + 2 * 24 * 60 * 60 * 1000
        store.license = { trial: true, expiresAt: twoDaysFromNow }
        expect(store.isLicenseExpiring).toBe(false)
      })
    })

    describe('isLicenseExpired', () => {
      it('returns false when license has not expired', () => {
        const thirtyDaysFromNow = Date.now() + 30 * 24 * 60 * 60 * 1000
        store.license = { trial: false, expiresAt: thirtyDaysFromNow }
        expect(store.isLicenseExpired).toBe(false)
      })

      it('returns true when license has expired', () => {
        const tenDaysAgo = Date.now() - 10 * 24 * 60 * 60 * 1000
        store.license = { trial: false, expiresAt: tenDaysAgo }
        expect(store.isLicenseExpired).toBe(true)
      })

      it('returns false for trial licenses (trial has separate expiry logic)', () => {
        const tenDaysAgo = Date.now() - 10 * 24 * 60 * 60 * 1000
        store.license = { trial: true, expiresAt: tenDaysAgo }
        expect(store.isLicenseExpired).toBe(false)
      })
    })

    describe('isTrialExpired', () => {
      it('returns true when trial has expired', () => {
        const pastTime = Date.now() - 10 * 24 * 60 * 60 * 1000
        store.license = { trial: true, expiresAt: pastTime }
        expect(store.isTrialExpired).toBe(true)
      })

      it('returns false when trial has not expired', () => {
        const futureTime = Date.now() + 10 * 24 * 60 * 60 * 1000
        store.license = { trial: true, expiresAt: futureTime }
        expect(store.isTrialExpired).toBe(false)
      })

      it('returns false for non-trial licenses', () => {
        const pastTime = Date.now() - 10 * 24 * 60 * 60 * 1000
        store.license = { trial: false, expiresAt: pastTime }
        expect(store.isTrialExpired).toBe(false)
      })
    })

    describe('availableModules', () => {
      it('returns the availableModules array', () => {
        store.license = { availableModules: ['request', 'problem'] }
        expect(store.availableModules).toEqual(['request', 'problem'])
      })

      it('returns empty array when no license is loaded', () => {
        expect(store.availableModules).toEqual([])
      })
    })

    describe('mspEnabled', () => {
      it('returns the mspEnabled value', () => {
        store.license = { mspEnabled: true }
        expect(store.mspEnabled).toBe(true)
      })

      it('returns false when mspEnabled is false', () => {
        store.license = { mspEnabled: false }
        expect(store.mspEnabled).toBe(false)
      })
    })

    describe('aiEnabled', () => {
      it('returns the aiEnabled value', () => {
        store.license = { aiEnabled: true }
        expect(store.aiEnabled).toBe(true)
      })
    })

    describe('isSaasApplication', () => {
      it('returns true when environmentType is aws-saas', () => {
        store.license = { environmentType: 'aws-saas' }
        expect(store.isSaasApplication).toBe(true)
      })

      it('returns false when environmentType is on-premise', () => {
        store.license = { environmentType: 'on-premise' }
        expect(store.isSaasApplication).toBe(false)
      })
    })

    describe('hasProjectRequesterLicense', () => {
      it('returns true when project module available and projectRequesterCount > 0', () => {
        store.license = { availableModules: ['project'], projectRequesterCount: 5 }
        expect(store.hasProjectRequesterLicense).toBe(true)
      })

      it('returns false when projectRequesterCount is 0', () => {
        store.license = { availableModules: ['project'], projectRequesterCount: 0 }
        expect(store.hasProjectRequesterLicense).toBe(false)
      })

      it('returns false when project module is not available', () => {
        store.license = { availableModules: ['request'], projectRequesterCount: 5 }
        expect(store.hasProjectRequesterLicense).toBe(false)
      })
    })

    describe('trialExpiresAt', () => {
      it('returns the expiresAt value', () => {
        const expiry = 1700000000000
        store.license = { expiresAt: expiry }
        expect(store.trialExpiresAt).toBe(expiry)
      })
    })
  })

  describe('actions', () => {
    describe('fetch', () => {
      it('calls getLicenseInformationApi', async () => {
        await store.fetch()
        expect(getLicenseInformationApi).toHaveBeenCalledTimes(1)
      })

      it('stores the result in license', async () => {
        getLicenseInformationApi.mockResolvedValueOnce({
          trial: false,
          status: 'active',
          availableModules: ['request'],
          expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
        })
        await store.fetch()
        expect(store.license.status).toBe('active')
        expect(store.license.availableModules).toContain('request')
      })

      it('returns the fetched data', async () => {
        const mockData = {
          trial: false,
          status: 'active',
          availableModules: [],
          expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
        }
        getLicenseInformationApi.mockResolvedValueOnce(mockData)
        const result = await store.fetch()
        expect(result).toEqual(mockData)
      })
    })

    describe('init', () => {
      it('calls fetch', async () => {
        const fetchSpy = vi.spyOn(store, 'fetch')
        await store.init()
        expect(fetchSpy).toHaveBeenCalledTimes(1)
      })
    })

    describe('updateLicense', () => {
      it('replaces the license with the given payload', () => {
        store.license = { status: 'active', availableModules: ['request'] }
        const newLicense = { status: 'suspended', availableModules: [] }
        store.updateLicense(newLicense)
        expect(store.license).toEqual(newLicense)
      })
    })

    describe('destroy', () => {
      it('clears the license', async () => {
        await store.fetch()
        expect(store.license).not.toEqual({})
        store.destroy()
        expect(store.license).toEqual({})
      })
    })
  })
})
