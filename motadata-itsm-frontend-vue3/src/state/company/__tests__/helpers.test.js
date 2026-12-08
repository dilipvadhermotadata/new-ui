import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('../api.js', () => ({
  getCompaniesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

import {
  useCompanyComputed,
  useCompanyMethods,
  useCompanyStore,
} from '../helpers.js'

describe('Company helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useCompanyComputed', () => {
    it('returns companiesOptions ref', () => {
      const computed = useCompanyComputed()
      expect(computed).toHaveProperty('companiesOptions')
    })

    it('returns isCompaniesLoaded ref', () => {
      const computed = useCompanyComputed()
      expect(computed).toHaveProperty('isCompaniesLoaded')
    })

    it('returns companyOptions ref', () => {
      const computed = useCompanyComputed()
      expect(computed).toHaveProperty('companyOptions')
    })

    it('isCompaniesLoaded.value is false by default', () => {
      const computed = useCompanyComputed()
      expect(computed.isCompaniesLoaded.value).toBe(false)
    })
  })

  describe('useCompanyMethods', () => {
    it('returns fetchCompany method', () => {
      const methods = useCompanyMethods()
      expect(methods).toHaveProperty('fetchCompany')
      expect(typeof methods.fetchCompany).toBe('function')
    })

    it('returns initCompany method', () => {
      const methods = useCompanyMethods()
      expect(methods).toHaveProperty('initCompany')
      expect(typeof methods.initCompany).toBe('function')
    })

    it('returns destroyCompany method', () => {
      const methods = useCompanyMethods()
      expect(methods).toHaveProperty('destroyCompany')
      expect(typeof methods.destroyCompany).toBe('function')
    })

    it('destroyCompany resets the store', () => {
      const store = useCompanyStore()
      store.companiesOptions = [{ id: 1, displayName: 'Acme' }]
      store.isCompaniesLoaded = true
      const methods = useCompanyMethods()
      methods.destroyCompany()
      expect(store.companiesOptions).toEqual([])
      expect(store.isCompaniesLoaded).toBe(false)
    })
  })

  describe('useCompanyStore re-export', () => {
    it('exports useCompanyStore', () => {
      expect(useCompanyStore).toBeDefined()
      expect(typeof useCompanyStore).toBe('function')
    })
  })
})
