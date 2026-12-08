import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/search', () => ({
  transformSearch: vi.fn((moduleName, data) => data),
  transformSearchForServer: vi.fn((moduleName, data) => data),
}))

vi.mock('../api.js', () => ({
  getSavedSearchApi: vi.fn().mockResolvedValue([]),
  saveSearchApi: vi.fn().mockResolvedValue({ id: 1, name: 'Test', qualifications: [] }),
  updateSearchApi: vi.fn().mockResolvedValue({ id: 1, name: 'Updated', qualifications: [] }),
  removeSearchApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@state/license/licenseStore', () => ({
  useLicenseStore: vi.fn(() => ({
    availableModules: ['request', 'problem', 'change'],
  })),
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({})),
}))

vi.mock('@state/preference/preferenceStore', () => ({
  usePreferenceStore: vi.fn(() => ({
    myAllowedModules: [],
    defaultSearchId: vi.fn(() => null),
  })),
}))

import { usePageComputed, usePageMethods, usePageStore } from '../helpers.js'

describe('Page helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('usePageComputed', () => {
    it('returns computed with pages ref', () => {
      const computed = usePageComputed()
      expect(computed).toHaveProperty('pages')
    })

    it('returns loading computed function for known modules', () => {
      const computed = usePageComputed()
      expect(computed).toHaveProperty('requestLoading')
      expect(computed).toHaveProperty('problemLoading')
      expect(computed).toHaveProperty('changeLoading')
    })

    it('returns searches computed function for known modules', () => {
      const computed = usePageComputed()
      expect(computed).toHaveProperty('requestSearches')
      expect(computed).toHaveProperty('problemSearches')
    })

    it('returns selectedSearch computed function for known modules', () => {
      const computed = usePageComputed()
      expect(computed).toHaveProperty('requestSelectedSearch')
    })

    it('returns searchCriterias computed function for known modules', () => {
      const computed = usePageComputed()
      expect(computed).toHaveProperty('requestSearchCriterias')
    })

    it('returns searchDirty computed function for known modules', () => {
      const computed = usePageComputed()
      expect(computed).toHaveProperty('requestSearchDirty')
    })

    it('loading function returns default true when module is not initialized', () => {
      const computed = usePageComputed()
      expect(computed.requestLoading()).toBe(true)
    })

    it('searches function returns default value when module not initialized', () => {
      const computed = usePageComputed()
      expect(computed.requestSearches()).toEqual([])
    })

    it('selectedSearch function returns default value when module not initialized', () => {
      const computed = usePageComputed()
      expect(computed.requestSelectedSearch()).toEqual({})
    })

    it('searchCriterias function returns default value when module not initialized', () => {
      const computed = usePageComputed()
      expect(computed.requestSearchCriterias()).toEqual([])
    })

    it('searchDirty function returns default value when module not initialized', () => {
      const computed = usePageComputed()
      expect(computed.requestSearchDirty()).toBe(false)
    })

    it('pageData function returns default value when module not initialized', () => {
      const computed = usePageComputed()
      expect(computed.requestPageData()).toEqual({})
    })

    it('listFilters function returns the stored filters, {} before any are set', () => {
      const computed = usePageComputed()
      expect(computed.technicianListFilters()).toEqual({})

      usePageStore().setListFilters('technician', { filterType: 'blocked' })
      expect(computed.technicianListFilters()).toEqual({ filterType: 'blocked' })
    })

    it('nextItemId function returns value from store', () => {
      const computed = usePageComputed()
      expect(typeof computed.requestNextItemId).toBe('function')
    })

    it('previousItemId function returns value from store', () => {
      const computed = usePageComputed()
      expect(typeof computed.requestPreviousItemId).toBe('function')
    })
  })

  describe('usePageMethods', () => {
    it('returns fetchPage method', () => {
      const methods = usePageMethods()
      expect(methods).toHaveProperty('fetchPage')
      expect(typeof methods.fetchPage).toBe('function')
    })

    it('returns selectPageSearch method', () => {
      const methods = usePageMethods()
      expect(methods).toHaveProperty('selectPageSearch')
    })

    it('returns addPageSearch method', () => {
      const methods = usePageMethods()
      expect(methods).toHaveProperty('addPageSearch')
    })

    it('returns updatePageSearch method', () => {
      const methods = usePageMethods()
      expect(methods).toHaveProperty('updatePageSearch')
    })

    it('returns removePageSearch method', () => {
      const methods = usePageMethods()
      expect(methods).toHaveProperty('removePageSearch')
    })

    it('returns updatePageSearchCriterias method', () => {
      const methods = usePageMethods()
      expect(methods).toHaveProperty('updatePageSearchCriterias')
    })

    it('returns setPageListIds method', () => {
      const methods = usePageMethods()
      expect(methods).toHaveProperty('setPageListIds')
    })

    it('returns destroyPage method', () => {
      const methods = usePageMethods()
      expect(methods).toHaveProperty('destroyPage')
    })

    it('returns destroyAllPages method', () => {
      const methods = usePageMethods()
      expect(methods).toHaveProperty('destroyAllPages')
    })

    it('returns module-specific fetch methods', () => {
      const methods = usePageMethods()
      expect(methods).toHaveProperty('fetchrequestPage')
      expect(methods).toHaveProperty('fetchproblemPage')
    })

    it('returns module-specific search methods', () => {
      const methods = usePageMethods()
      expect(methods).toHaveProperty('requestSetSearches')
      expect(methods).toHaveProperty('requestSelectSearch')
      expect(methods).toHaveProperty('requestAddSearch')
      expect(methods).toHaveProperty('requestUpdateSearch')
      expect(methods).toHaveProperty('requestRemoveSearch')
    })

    it('returns module-specific criteria update methods', () => {
      const methods = usePageMethods()
      expect(methods).toHaveProperty('requestUpdateSearchCriterias')
    })

    it('returns module-specific listIds setter', () => {
      const methods = usePageMethods()
      expect(methods).toHaveProperty('requestSetListIds')
    })

    it('returns module-specific reset method', () => {
      const methods = usePageMethods()
      expect(methods).toHaveProperty('requestPageReset')
    })

    it('module-specific fetch method delegates to store', async () => {
      const store = usePageStore()
      const spy = vi.spyOn(store, 'fetch')
      const methods = usePageMethods()
      await methods['fetchrequestPage']({ limit: 10 })
      expect(spy).toHaveBeenCalledWith('request', { limit: 10 })
    })

    it('module-specific setSearches method delegates to store', () => {
      const store = usePageStore()
      const spy = vi.spyOn(store, 'setSearches')
      const methods = usePageMethods()
      methods.requestSetSearches([{ id: 1, name: 'Test' }])
      expect(spy).toHaveBeenCalledWith('request', [{ id: 1, name: 'Test' }])
    })

    it('module-specific selectSearch method delegates to store', () => {
      const store = usePageStore()
      const spy = vi.spyOn(store, 'selectSearch')
      const methods = usePageMethods()
      methods.requestSelectSearch({ id: 1 })
      expect(spy).toHaveBeenCalledWith('request', { id: 1 })
    })

    it('module-specific addSearch method delegates to store', async () => {
      const store = usePageStore()
      const spy = vi.spyOn(store, 'addSearch')
      const methods = usePageMethods()
      await methods.requestAddSearch({ name: 'New Search' })
      expect(spy).toHaveBeenCalledWith('request', { name: 'New Search' })
    })

    it('module-specific updateSearch method delegates to store', async () => {
      const store = usePageStore()
      const spy = vi.spyOn(store, 'updateSearch')
      const methods = usePageMethods()
      await methods.requestUpdateSearch({ id: 1, name: 'Updated' })
      expect(spy).toHaveBeenCalledWith('request', { id: 1, name: 'Updated' })
    })

    it('module-specific removeSearch method delegates to store', async () => {
      const store = usePageStore()
      const spy = vi.spyOn(store, 'removeSearch')
      const methods = usePageMethods()
      await methods.requestRemoveSearch(1)
      expect(spy).toHaveBeenCalledWith('request', 1)
    })

    it('module-specific updateSearchCriterias method delegates to store', () => {
      const store = usePageStore()
      const spy = vi.spyOn(store, 'updateSearchCriterias')
      const methods = usePageMethods()
      methods.requestUpdateSearchCriterias([{ field: 'status', value: 'open' }])
      expect(spy).toHaveBeenCalledWith('request', [{ field: 'status', value: 'open' }])
    })

    it('module-specific pageReset method delegates to store', () => {
      const store = usePageStore()
      const spy = vi.spyOn(store, 'reset')
      const methods = usePageMethods()
      methods.requestPageReset()
      expect(spy).toHaveBeenCalledWith('request')
    })

    it('module-specific setListIds method delegates to store', () => {
      const store = usePageStore()
      const spy = vi.spyOn(store, 'setListIds')
      const methods = usePageMethods()
      methods.requestSetListIds([1, 2, 3])
      expect(spy).toHaveBeenCalledWith('request', [1, 2, 3])
    })

    it('module-specific setSearchDirty method delegates to store', () => {
      const store = usePageStore()
      const spy = vi.spyOn(store, 'setDirty')
      const methods = usePageMethods()
      methods.requestSetSearchDirty(true)
      expect(spy).toHaveBeenCalledWith('request', true)
    })

    it('module-specific setPageData method delegates to store', () => {
      const store = usePageStore()
      const spy = vi.spyOn(store, 'setPageData')
      const methods = usePageMethods()
      methods.requestSetPageData({ total: 50 })
      expect(spy).toHaveBeenCalledWith('request', { total: 50 })
    })

    it('module-specific setListFilters method delegates to store', () => {
      const store = usePageStore()
      const spy = vi.spyOn(store, 'setListFilters')
      const methods = usePageMethods()
      methods.technicianSetListFilters({ filterType: 'archived' })
      expect(spy).toHaveBeenCalledWith('technician', { filterType: 'archived' })
    })

    it('setPageListFilters delegates to store with the given module', () => {
      const store = usePageStore()
      const spy = vi.spyOn(store, 'setListFilters')
      usePageMethods().setPageListFilters('requester', { filterType: 'verified' })
      expect(spy).toHaveBeenCalledWith('requester', { filterType: 'verified' })
    })

    it('destroyAllPages delegates to store', () => {
      const store = usePageStore()
      const spy = vi.spyOn(store, 'destroyAll')
      const methods = usePageMethods()
      methods.destroyAllPages()
      expect(spy).toHaveBeenCalled()
    })
  })

  describe('usePageStore re-export', () => {
    it('exports usePageStore', () => {
      expect(usePageStore).toBeDefined()
      expect(typeof usePageStore).toBe('function')
    })
  })
})
