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
    currencyIds: [1],
    productSetupDone: true,
  }),
  updateOrganizationApi: vi.fn().mockResolvedValue({
    id: 1,
    name: 'Updated Corp',
    timezone: 'UTC',
  }),
}))

import { useOrganizationStore } from '../organizationStore.js'
import { getOrganizationApi, updateOrganizationApi } from '../api.js'

describe('useOrganizationStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useOrganizationStore()
  })

  describe('initial state', () => {
    it('initializes with empty organization object', () => {
      expect(store.organization).toEqual({})
    })
  })

  describe('getters', () => {
    beforeEach(() => {
      store.organization = {
        id: 1,
        name: 'Test Corp',
        timezone: 'America/New_York',
        defaultLanguage: 'en_US',
        multiTenantEnabled: true,
        multiTenantEnvironment: false,
        currencyIds: [1, 2],
        productSetupDone: true,
      }
    })

    describe('defaultTimeZone', () => {
      it('returns the organization timezone', () => {
        expect(store.defaultTimeZone).toBe('America/New_York')
      })
    })

    describe('multiTenantEnabled', () => {
      it('returns true when multiTenantEnabled is true', () => {
        expect(store.multiTenantEnabled).toBe(true)
      })
    })

    describe('multiTenantEnvironment', () => {
      it('returns the multiTenantEnvironment value', () => {
        expect(store.multiTenantEnvironment).toBe(false)
      })
    })

    describe('organizationIsRtl', () => {
      it('returns false for non-RTL language', () => {
        store.organization.defaultLanguage = 'en_US'
        expect(store.organizationIsRtl).toBe(false)
      })

      it('returns true for Arabic (ar) language', () => {
        store.organization.defaultLanguage = 'ar_SA'
        expect(store.organizationIsRtl).toBe(true)
      })
    })

    describe('enabledCurrency', () => {
      it('returns the currencyIds array', () => {
        expect(store.enabledCurrency).toEqual([1, 2])
      })
    })

    describe('productSetupDone', () => {
      it('returns true when setup is done', () => {
        expect(store.productSetupDone).toBe(true)
      })

      it('returns false when setup is not done', () => {
        store.organization.productSetupDone = false
        expect(store.productSetupDone).toBe(false)
      })
    })
  })

  describe('fetch action', () => {
    it('calls getOrganizationApi', async () => {
      await store.fetch()
      expect(getOrganizationApi).toHaveBeenCalledTimes(1)
    })

    it('stores the fetched organization', async () => {
      getOrganizationApi.mockResolvedValueOnce({
        id: 5,
        name: 'New Corp',
        timezone: 'Europe/London',
      })
      await store.fetch()
      expect(store.organization.id).toBe(5)
      expect(store.organization.name).toBe('New Corp')
    })

    it('returns the fetched organization data', async () => {
      const mockData = { id: 1, name: 'Test Corp', timezone: 'UTC' }
      getOrganizationApi.mockResolvedValueOnce(mockData)
      const result = await store.fetch()
      expect(result).toEqual(mockData)
    })

    it('passes params to getOrganizationApi', async () => {
      await store.fetch({ section: 'general' })
      expect(getOrganizationApi).toHaveBeenCalledWith({ section: 'general' })
    })

    it('always calls API on fetch even when data exists (caching removed)', async () => {
      store.$patch({ organization: { id: 1, name: 'Existing' } })
      getOrganizationApi.mockResolvedValueOnce({ id: 1, name: 'Existing' })
      await store.fetch()
      expect(getOrganizationApi).toHaveBeenCalled()
    })

    it('refetches when force is true even if data exists', async () => {
      store.$patch({ organization: { id: 1, name: 'Existing' } })
      getOrganizationApi.mockResolvedValueOnce({ id: 2, name: 'Updated' })
      await store.fetch({ force: true })
      expect(getOrganizationApi).toHaveBeenCalled()
      expect(store.organization.name).toBe('Updated')
    })
  })

  describe('init action', () => {
    it('calls fetch when user is logged in', async () => {
      const fetchSpy = vi.spyOn(store, 'fetch')
      await store.init()
      expect(fetchSpy).toHaveBeenCalledTimes(1)
    })

    it('does not call fetch when user is not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      const fetchSpy = vi.spyOn(store, 'fetch')
      await store.init()
      expect(fetchSpy).not.toHaveBeenCalled()
    })
  })

  describe('updateOrganization action', () => {
    it('calls updateOrganizationApi with payload', async () => {
      const payload = { id: 1, name: 'Updated Corp', timezone: 'UTC' }
      await store.updateOrganization(payload)
      expect(updateOrganizationApi).toHaveBeenCalledWith(payload)
    })

    it('updates the organization in state', async () => {
      updateOrganizationApi.mockResolvedValueOnce({
        id: 1,
        name: 'Updated Corp',
        timezone: 'UTC',
      })
      await store.updateOrganization({ id: 1, name: 'Updated Corp' })
      expect(store.organization.name).toBe('Updated Corp')
    })

    it('returns the updated organization data', async () => {
      const updatedData = { id: 1, name: 'Updated Corp', timezone: 'UTC' }
      updateOrganizationApi.mockResolvedValueOnce(updatedData)
      const result = await store.updateOrganization({ id: 1, name: 'Updated Corp' })
      expect(result).toEqual(updatedData)
    })
  })

  describe('destroy action', () => {
    it('resets organization to empty object', async () => {
      await store.fetch()
      expect(store.organization).not.toEqual({})
      store.destroy()
      expect(store.organization).toEqual({})
    })
  })
})
