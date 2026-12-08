import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('../api.js', () => ({
  getCompaniesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

import { useCompanyStore } from '../companyStore.js'
import { getCompaniesApi } from '../api.js'

describe('useCompanyStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useCompanyStore()
  })

  describe('initial state', () => {
    it('initializes with empty companiesOptions array', () => {
      expect(store.companiesOptions).toEqual([])
    })

    it('initializes isCompaniesLoaded as false', () => {
      expect(store.isCompaniesLoaded).toBe(false)
    })
  })

  describe('companyOptions getter', () => {
    it('returns empty array when no companies loaded', () => {
      expect(store.companyOptions).toEqual([])
    })

    it('maps each company to include key and text from id and displayName', () => {
      store.companiesOptions = [
        { id: 1, displayName: 'Acme Corp', someOtherField: 'x' },
        { id: 2, displayName: 'Beta Inc', someOtherField: 'y' },
      ]
      const options = store.companyOptions
      expect(options[0].key).toBe(1)
      expect(options[0].text).toBe('Acme Corp')
      expect(options[1].key).toBe(2)
      expect(options[1].text).toBe('Beta Inc')
    })

    it('preserves other company fields in options', () => {
      store.companiesOptions = [{ id: 1, displayName: 'Acme', logo: 'logo.png' }]
      const options = store.companyOptions
      expect(options[0].logo).toBe('logo.png')
    })
  })

  describe('fetch action', () => {
    it('calls getCompaniesApi', async () => {
      await store.fetch()
      expect(getCompaniesApi).toHaveBeenCalledTimes(1)
    })

    it('stores the fetched companies', async () => {
      getCompaniesApi.mockResolvedValueOnce({
        items: [
          { id: 1, displayName: 'Acme Corp' },
          { id: 2, displayName: 'Beta Inc' },
        ],
        total: 2,
      })
      await store.fetch()
      expect(store.companiesOptions).toHaveLength(2)
      expect(store.companiesOptions[0].id).toBe(1)
    })

    it('sets isCompaniesLoaded to true after fetch', async () => {
      await store.fetch()
      expect(store.isCompaniesLoaded).toBe(true)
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

  describe('destroy action', () => {
    it('resets companiesOptions to empty array', async () => {
      getCompaniesApi.mockResolvedValueOnce({
        items: [{ id: 1, displayName: 'Acme' }],
        total: 1,
      })
      await store.fetch()
      store.destroy()
      expect(store.companiesOptions).toEqual([])
    })

    it('resets isCompaniesLoaded to false', async () => {
      await store.fetch()
      expect(store.isCompaniesLoaded).toBe(true)
      store.destroy()
      expect(store.isCompaniesLoaded).toBe(false)
    })
  })
})
