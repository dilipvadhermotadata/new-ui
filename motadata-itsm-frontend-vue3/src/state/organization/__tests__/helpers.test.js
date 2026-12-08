import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('@utils/language-map', () => ({
  LANGUAGE_MAP: {
    en_US: 'en',
    ar_SA: 'ar',
  },
}))

vi.mock('../api.js', () => ({
  getOrganizationApi: vi.fn().mockResolvedValue({
    id: 1,
    name: 'Test Corp',
    timezone: 'UTC',
    defaultLanguage: 'en_US',
    multiTenantEnabled: false,
    multiTenantEnvironment: false,
    currencyIds: [],
    productSetupDone: true,
  }),
  updateOrganizationApi: vi.fn().mockResolvedValue({
    id: 1,
    name: 'Updated Corp',
  }),
}))

import {
  useOrganizationComputed,
  useOrganizationMethods,
} from '../helpers.js'
import { useOrganizationStore } from '../organizationStore.js'

describe('Organization helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useOrganizationComputed', () => {
    it('returns organization ref', () => {
      const computed = useOrganizationComputed()
      expect(computed).toHaveProperty('organization')
    })

    it('returns defaultTimeZone ref', () => {
      const computed = useOrganizationComputed()
      expect(computed).toHaveProperty('defaultTimeZone')
    })

    it('returns organizationIsRtl ref', () => {
      const computed = useOrganizationComputed()
      expect(computed).toHaveProperty('organizationIsRtl')
    })

    it('returns multiTenantEnabled ref', () => {
      const computed = useOrganizationComputed()
      expect(computed).toHaveProperty('multiTenantEnabled')
    })

    it('returns multiTenantEnvironment ref', () => {
      const computed = useOrganizationComputed()
      expect(computed).toHaveProperty('multiTenantEnvironment')
    })

    it('returns enabledCurrency ref', () => {
      const computed = useOrganizationComputed()
      expect(computed).toHaveProperty('enabledCurrency')
    })

    it('returns productSetupDone ref', () => {
      const computed = useOrganizationComputed()
      expect(computed).toHaveProperty('productSetupDone')
    })
  })

  describe('useOrganizationMethods', () => {
    it('returns fetchOrganization method', () => {
      const methods = useOrganizationMethods()
      expect(methods).toHaveProperty('fetchOrganization')
      expect(typeof methods.fetchOrganization).toBe('function')
    })

    it('returns updateOrganization method', () => {
      const methods = useOrganizationMethods()
      expect(methods).toHaveProperty('updateOrganization')
      expect(typeof methods.updateOrganization).toBe('function')
    })

    it('fetchOrganization calls the store fetch action', async () => {
      const store = useOrganizationStore()
      const fetchSpy = vi.spyOn(store, 'fetch')
      const methods = useOrganizationMethods()
      await methods.fetchOrganization()
      expect(fetchSpy).toHaveBeenCalledTimes(1)
    })

    it('updateOrganization calls the store updateOrganization action', async () => {
      const store = useOrganizationStore()
      const updateSpy = vi.spyOn(store, 'updateOrganization')
      const methods = useOrganizationMethods()
      const payload = { id: 1, name: 'New Name' }
      await methods.updateOrganization(payload)
      expect(updateSpy).toHaveBeenCalledWith(payload)
    })
  })

  describe('useOrganizationStore is accessible', () => {
    it('can create the organization store', () => {
      const store = useOrganizationStore()
      expect(store).toBeDefined()
      expect(store.organization).toEqual({})
    })
  })
})
