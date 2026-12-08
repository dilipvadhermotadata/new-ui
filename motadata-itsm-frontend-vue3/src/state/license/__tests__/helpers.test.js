import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getLicenseInformationApi: vi.fn().mockResolvedValue({
    trial: false,
    status: 'active',
    expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
    availableModules: ['request', 'problem'],
    mspEnabled: false,
    aiEnabled: true,
  }),
}))

import {
  useLicenseComputed,
  useLicenseMethods,
  useLicenseStore,
} from '../helpers.js'

describe('License helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useLicenseComputed', () => {
    it('returns license ref', () => {
      const computed = useLicenseComputed()
      expect(computed).toHaveProperty('license')
    })

    it('returns isTrial ref', () => {
      const computed = useLicenseComputed()
      expect(computed).toHaveProperty('isTrial')
    })

    it('returns isSuspended ref', () => {
      const computed = useLicenseComputed()
      expect(computed).toHaveProperty('isSuspended')
    })

    it('returns isLicenseExpiring ref', () => {
      const computed = useLicenseComputed()
      expect(computed).toHaveProperty('isLicenseExpiring')
    })

    it('returns isTrialExpired ref', () => {
      const computed = useLicenseComputed()
      expect(computed).toHaveProperty('isTrialExpired')
    })

    it('returns isLicenseExpired ref', () => {
      const computed = useLicenseComputed()
      expect(computed).toHaveProperty('isLicenseExpired')
    })

    it('returns availableModules ref', () => {
      const computed = useLicenseComputed()
      expect(computed).toHaveProperty('availableModules')
    })

    it('returns mspEnabled ref', () => {
      const computed = useLicenseComputed()
      expect(computed).toHaveProperty('mspEnabled')
    })

    it('returns mspPortal ref', () => {
      const computed = useLicenseComputed()
      expect(computed).toHaveProperty('mspPortal')
    })

    it('returns isSaasApplication ref', () => {
      const computed = useLicenseComputed()
      expect(computed).toHaveProperty('isSaasApplication')
    })

    it('returns aiEnabled ref', () => {
      const computed = useLicenseComputed()
      expect(computed).toHaveProperty('aiEnabled')
    })

    it('returns hasProjectRequesterLicense ref', () => {
      const computed = useLicenseComputed()
      expect(computed).toHaveProperty('hasProjectRequesterLicense')
    })

    it('returns userLicenseType ref', () => {
      const computed = useLicenseComputed()
      expect(computed).toHaveProperty('userLicenseType')
    })

    it('returns trialExpiresAt ref', () => {
      const computed = useLicenseComputed()
      expect(computed).toHaveProperty('trialExpiresAt')
    })
  })

  describe('useLicenseMethods', () => {
    it('returns initLicense method', () => {
      const methods = useLicenseMethods()
      expect(methods).toHaveProperty('initLicense')
      expect(typeof methods.initLicense).toBe('function')
    })

    it('returns fetchLicense method', () => {
      const methods = useLicenseMethods()
      expect(methods).toHaveProperty('fetchLicense')
      expect(typeof methods.fetchLicense).toBe('function')
    })

    it('returns updateLicense method', () => {
      const methods = useLicenseMethods()
      expect(methods).toHaveProperty('updateLicense')
      expect(typeof methods.updateLicense).toBe('function')
    })

    it('returns destroyLicense method', () => {
      const methods = useLicenseMethods()
      expect(methods).toHaveProperty('destroyLicense')
      expect(typeof methods.destroyLicense).toBe('function')
    })

    it('fetchLicense calls the store fetch action', async () => {
      const store = useLicenseStore()
      const fetchSpy = vi.spyOn(store, 'fetch')
      const methods = useLicenseMethods()
      await methods.fetchLicense()
      expect(fetchSpy).toHaveBeenCalledTimes(1)
    })

    it('destroyLicense clears the license', async () => {
      const store = useLicenseStore()
      store.license = { status: 'active', availableModules: ['request'] }
      const methods = useLicenseMethods()
      methods.destroyLicense()
      expect(store.license).toEqual({})
    })
  })

  describe('useLicenseStore re-export', () => {
    it('exports useLicenseStore', () => {
      expect(useLicenseStore).toBeDefined()
      expect(typeof useLicenseStore).toBe('function')
    })
  })
})
