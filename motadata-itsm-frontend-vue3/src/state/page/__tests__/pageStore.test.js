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
  saveSearchApi: vi.fn().mockResolvedValue({ id: 'new', name: 'New', qualifications: [] }),
  updateSearchApi: vi
    .fn()
    .mockResolvedValue({ id: 'existing', name: 'Updated', qualifications: [] }),
  removeSearchApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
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

import { usePageStore } from '../pageStore.js'
import { getSavedSearchApi, saveSearchApi, updateSearchApi, removeSearchApi } from '../api.js'
import { usePreferenceStore } from '@state/preference/preferenceStore'
import { isPortalLogin } from '@utils/auth'

describe('usePageStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    sessionStorage.clear()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = usePageStore()
  })

  describe('initial state', () => {
    it('initializes with empty pages object', () => {
      expect(store.pages).toEqual({})
    })
  })

  describe('getPageProperty', () => {
    it('returns true for loading when module state does not exist (default state)', () => {
      expect(store.getPageProperty('request', 'loading')).toBe(true)
    })

    it('returns empty array for searches by default', () => {
      expect(store.getPageProperty('request', 'searches')).toEqual([])
    })

    it('returns empty object for selectedSearch by default', () => {
      expect(store.getPageProperty('request', 'selectedSearch')).toEqual({})
    })

    it('returns false for searchDirty by default', () => {
      expect(store.getPageProperty('request', 'searchDirty')).toBe(false)
    })

    it('returns actual value after state is set', () => {
      store._ensureState('request')
      store.pages['request'].loading = false
      expect(store.getPageProperty('request', 'loading')).toBe(false)
    })

    it('returns currentListIds from sessionStorage when page state is missing', () => {
      sessionStorage.setItem('page_request_listIds', JSON.stringify([10, 20, 30]))
      expect(store.getPageProperty('request', 'currentListIds')).toEqual([10, 20, 30])
    })

    it('returns default empty array for currentListIds when no sessionStorage data exists', () => {
      expect(store.getPageProperty('request', 'currentListIds')).toEqual([])
    })

    it('returns default value when sessionStorage contains invalid JSON for currentListIds', () => {
      sessionStorage.setItem('page_request_listIds', 'not-valid-json{{{')
      expect(store.getPageProperty('request', 'currentListIds')).toEqual([])
    })

    it('does not check sessionStorage for non-currentListIds properties when page is missing', () => {
      sessionStorage.setItem('page_request_listIds', JSON.stringify([1, 2]))
      // For a non-currentListIds property, it should return default, not sessionStorage
      expect(store.getPageProperty('request', 'loading')).toBe(true)
    })

    it('returns empty object for pageData by default', () => {
      expect(store.getPageProperty('request', 'pageData')).toEqual({})
    })

    it('returns empty array for searchCriterias by default', () => {
      expect(store.getPageProperty('request', 'searchCriterias')).toEqual([])
    })

    it('returns currentListIds from state when page state exists (not sessionStorage)', () => {
      sessionStorage.setItem('page_request_listIds', JSON.stringify([100, 200]))
      store._ensureState('request')
      store.pages['request'].currentListIds = [1, 2, 3]
      expect(store.getPageProperty('request', 'currentListIds')).toEqual([1, 2, 3])
    })
  })

  describe('getNextItemId', () => {
    it('returns undefined when no list is set', () => {
      expect(store.getNextItemId('request', 2)).toBeUndefined()
    })

    it('returns the next id after setListIds', () => {
      store.setListIds('request', [1, 2, 3])
      expect(store.getNextItemId('request', 2)).toBe(3)
    })

    it('returns undefined when itemId is last in the list', () => {
      store.setListIds('request', [1, 2, 3])
      expect(store.getNextItemId('request', 3)).toBeUndefined()
    })

    it('returns undefined when itemId is not in the list', () => {
      store.setListIds('request', [1, 2, 3])
      expect(store.getNextItemId('request', 99)).toBeUndefined()
    })

    it('handles string/number id comparison correctly', () => {
      store.setListIds('request', [1, 2, 3])
      expect(store.getNextItemId('request', '1')).toBe(2)
    })

    it('falls back to sessionStorage when state currentListIds is empty', () => {
      sessionStorage.setItem('page_request_listIds', JSON.stringify([10, 20, 30]))
      store._ensureState('request')
      store.pages['request'].currentListIds = []
      expect(store.getNextItemId('request', 10)).toBe(20)
    })

    it('falls back to sessionStorage when page state does not exist', () => {
      sessionStorage.setItem('page_request_listIds', JSON.stringify([5, 6, 7]))
      expect(store.getNextItemId('request', 5)).toBe(6)
    })

    it('returns undefined when sessionStorage contains invalid JSON', () => {
      sessionStorage.setItem('page_request_listIds', '{invalid}')
      expect(store.getNextItemId('request', 1)).toBeUndefined()
    })

    it('returns undefined when sessionStorage fallback list is empty', () => {
      sessionStorage.setItem('page_request_listIds', JSON.stringify([]))
      expect(store.getNextItemId('request', 1)).toBeUndefined()
    })
  })

  describe('getPreviousItemId', () => {
    it('returns undefined when no list is set', () => {
      expect(store.getPreviousItemId('request', 2)).toBeUndefined()
    })

    it('returns the previous id after setListIds', () => {
      store.setListIds('request', [1, 2, 3])
      expect(store.getPreviousItemId('request', 2)).toBe(1)
    })

    it('returns undefined when itemId is first in the list', () => {
      store.setListIds('request', [1, 2, 3])
      expect(store.getPreviousItemId('request', 1)).toBeUndefined()
    })

    it('returns undefined when itemId is not in the list', () => {
      store.setListIds('request', [1, 2, 3])
      expect(store.getPreviousItemId('request', 99)).toBeUndefined()
    })

    it('falls back to sessionStorage when state currentListIds is empty', () => {
      sessionStorage.setItem('page_request_listIds', JSON.stringify([10, 20, 30]))
      store._ensureState('request')
      store.pages['request'].currentListIds = []
      expect(store.getPreviousItemId('request', 20)).toBe(10)
    })

    it('falls back to sessionStorage when page state does not exist', () => {
      sessionStorage.setItem('page_request_listIds', JSON.stringify([5, 6, 7]))
      expect(store.getPreviousItemId('request', 7)).toBe(6)
    })

    it('returns undefined when sessionStorage contains invalid JSON', () => {
      sessionStorage.setItem('page_request_listIds', '{bad-json}')
      expect(store.getPreviousItemId('request', 1)).toBeUndefined()
    })

    it('returns undefined when sessionStorage fallback list is empty', () => {
      sessionStorage.setItem('page_request_listIds', JSON.stringify([]))
      expect(store.getPreviousItemId('request', 1)).toBeUndefined()
    })

    it('handles string/number id comparison correctly', () => {
      store.setListIds('request', [1, 2, 3])
      expect(store.getPreviousItemId('request', '3')).toBe(2)
    })
  })

  describe('_ensureState', () => {
    it('creates default state for a new module', () => {
      store._ensureState('request')
      expect(store.pages['request']).toBeDefined()
      expect(store.pages['request'].loading).toBe(true)
      expect(store.pages['request'].searches).toEqual([])
      expect(store.pages['request'].selectedSearch).toEqual({})
      expect(store.pages['request'].searchCriterias).toEqual([])
      expect(store.pages['request'].searchDirty).toBe(false)
      expect(store.pages['request'].pageData).toEqual({})
    })

    it('does not overwrite existing state', () => {
      store._ensureState('request')
      store.pages['request'].loading = false
      store.pages['request'].searches = [{ id: 1 }]
      store._ensureState('request')
      expect(store.pages['request'].loading).toBe(false)
      expect(store.pages['request'].searches).toEqual([{ id: 1 }])
    })

    it('restores currentListIds from sessionStorage when creating new state', () => {
      sessionStorage.setItem('page_request_listIds', JSON.stringify([10, 20, 30]))
      store._ensureState('request')
      expect(store.pages['request'].currentListIds).toEqual([10, 20, 30])
    })

    it('defaults currentListIds to empty array when sessionStorage is empty', () => {
      store._ensureState('request')
      expect(store.pages['request'].currentListIds).toEqual([])
    })

    it('defaults currentListIds to empty array when sessionStorage has invalid JSON', () => {
      sessionStorage.setItem('page_request_listIds', 'not-json!!!')
      store._ensureState('request')
      expect(store.pages['request'].currentListIds).toEqual([])
    })
  })

  describe('setListIds', () => {
    it('updates currentListIds in state', () => {
      store.setListIds('request', [1, 2, 3])
      expect(store.pages['request'].currentListIds).toEqual([1, 2, 3])
    })

    it('saves to sessionStorage', () => {
      store.setListIds('request', [10, 20])
      const stored = sessionStorage.getItem('page_request_listIds')
      expect(JSON.parse(stored)).toEqual([10, 20])
    })

    it('initializes the module state if not existing', () => {
      expect(store.pages['problem']).toBeUndefined()
      store.setListIds('problem', [5, 6, 7])
      expect(store.pages['problem']).toBeDefined()
      expect(store.pages['problem'].currentListIds).toEqual([5, 6, 7])
    })

    it('handles sessionStorage write failure silently', () => {
      const originalSetItem = sessionStorage.setItem
      sessionStorage.setItem = vi.fn(() => {
        throw new Error('QuotaExceededError')
      })
      expect(() => store.setListIds('request', [1, 2, 3])).not.toThrow()
      expect(store.pages['request'].currentListIds).toEqual([1, 2, 3])
      sessionStorage.setItem = originalSetItem
    })
  })

  describe('setSearches', () => {
    it('sets searches for a module', () => {
      store.setSearches('request', [{ id: 1, name: 'All' }])
      expect(store.pages['request'].searches).toHaveLength(1)
      expect(store.pages['request'].searches[0].id).toBe(1)
    })

    it('handles null/undefined gracefully', () => {
      store.setSearches('request', null)
      expect(store.pages['request'].searches).toEqual([])
    })

    it('initializes module state if not existing', () => {
      expect(store.pages['problem']).toBeUndefined()
      store.setSearches('problem', [{ id: 1 }])
      expect(store.pages['problem']).toBeDefined()
    })

    it('handles undefined gracefully', () => {
      store.setSearches('request', undefined)
      expect(store.pages['request'].searches).toEqual([])
    })

    it('freezes each search object', () => {
      store.setSearches('request', [{ id: 1, name: 'All' }])
      expect(Object.isFrozen(store.pages['request'].searches[0])).toBe(true)
    })
  })

  describe('selectSearch', () => {
    beforeEach(() => {
      store._ensureState('request')
      store.pages['request'].searches = [
        Object.freeze({ id: 1, name: 'All', qualifications: [] }),
        Object.freeze({ id: 2, name: 'Open', qualifications: [{ field: 'status' }] }),
      ]
    })

    it('sets selectedSearch for the module', () => {
      const search = { id: 1, name: 'All', qualifications: [] }
      store.selectSearch('request', search)
      expect(store.pages['request'].selectedSearch.id).toBe(1)
    })

    it('sets searchCriterias from the search qualifications', () => {
      const search = { id: 2, name: 'Open', qualifications: [{ field: 'status' }] }
      store.selectSearch('request', search)
      expect(store.pages['request'].searchCriterias).toEqual([{ field: 'status' }])
    })

    it('sets searchCriterias to empty array when qualifications are missing', () => {
      const search = { id: 1, name: 'All' }
      store.selectSearch('request', search)
      expect(store.pages['request'].searchCriterias).toEqual([])
    })

    it('resets searchDirty to false', () => {
      store.pages['request'].searchDirty = true
      store.selectSearch('request', { id: 1, name: 'All', qualifications: [] })
      expect(store.pages['request'].searchDirty).toBe(false)
    })

    it('handles null search gracefully', () => {
      store.selectSearch('request', null)
      expect(store.pages['request'].searchCriterias).toEqual([])
      expect(store.pages['request'].searchDirty).toBe(false)
    })

    it('handles undefined search gracefully', () => {
      store.selectSearch('request', undefined)
      expect(store.pages['request'].searchCriterias).toEqual([])
      expect(store.pages['request'].searchDirty).toBe(false)
    })

    it('freezes the selected search object', () => {
      store.selectSearch('request', { id: 1, name: 'All', qualifications: [] })
      expect(Object.isFrozen(store.pages['request'].selectedSearch)).toBe(true)
    })
  })

  describe('addSearch', () => {
    it('calls saveSearchApi with module name and search', async () => {
      store._ensureState('request')
      store.pages['request'].searches = []
      saveSearchApi.mockResolvedValueOnce({ id: 99, name: 'New Search', qualifications: [] })
      await store.addSearch('request', { name: 'New Search', qualifications: [] })
      expect(saveSearchApi).toHaveBeenCalledWith('request', {
        name: 'New Search',
        qualifications: [],
      })
    })

    it('adds the returned search to the searches array', async () => {
      store._ensureState('request')
      store.pages['request'].searches = []
      saveSearchApi.mockResolvedValueOnce({ id: 99, name: 'New Search', qualifications: [] })
      await store.addSearch('request', { name: 'New Search', qualifications: [] })
      expect(store.pages['request'].searches).toHaveLength(1)
      expect(store.pages['request'].searches[0].id).toBe(99)
    })

    it('selects the newly added search', async () => {
      store._ensureState('request')
      store.pages['request'].searches = []
      saveSearchApi.mockResolvedValueOnce({ id: 99, name: 'New Search', qualifications: [] })
      await store.addSearch('request', { name: 'New Search', qualifications: [] })
      expect(store.pages['request'].selectedSearch.id).toBe(99)
    })

    it('propagates API error when saveSearchApi rejects', async () => {
      store._ensureState('request')
      store.pages['request'].searches = []
      saveSearchApi.mockRejectedValueOnce(new Error('Save failed'))
      await expect(store.addSearch('request', { name: 'Test' })).rejects.toThrow('Save failed')
    })

    it('initializes module state if not existing before adding', async () => {
      saveSearchApi.mockResolvedValueOnce({ id: 50, name: 'New', qualifications: [] })
      await store.addSearch('problem', { name: 'New', qualifications: [] })
      expect(store.pages['problem']).toBeDefined()
      expect(store.pages['problem'].searches).toHaveLength(1)
    })

    it('sets searchCriterias from the newly added search', async () => {
      store._ensureState('request')
      store.pages['request'].searches = []
      saveSearchApi.mockResolvedValueOnce({
        id: 99,
        name: 'Filtered',
        qualifications: [{ field: 'priority', value: 'high' }],
      })
      await store.addSearch('request', {
        name: 'Filtered',
        qualifications: [{ field: 'priority', value: 'high' }],
      })
      expect(store.pages['request'].searchCriterias).toEqual([{ field: 'priority', value: 'high' }])
    })

    it('freezes the newly added search object', async () => {
      store._ensureState('request')
      store.pages['request'].searches = []
      saveSearchApi.mockResolvedValueOnce({ id: 99, name: 'New', qualifications: [] })
      await store.addSearch('request', { name: 'New', qualifications: [] })
      expect(Object.isFrozen(store.pages['request'].searches[0])).toBe(true)
    })
  })

  describe('updateSearch', () => {
    beforeEach(() => {
      store._ensureState('request')
      store.pages['request'].searches = [
        Object.freeze({ id: 'existing', name: 'Original', qualifications: [] }),
      ]
    })

    it('calls updateSearchApi with module name and search', async () => {
      updateSearchApi.mockResolvedValueOnce({ id: 'existing', name: 'Updated', qualifications: [] })
      await store.updateSearch('request', { id: 'existing', name: 'Updated', qualifications: [] })
      expect(updateSearchApi).toHaveBeenCalledWith('request', {
        id: 'existing',
        name: 'Updated',
        qualifications: [],
      })
    })

    it('replaces the existing search in the searches array', async () => {
      updateSearchApi.mockResolvedValueOnce({ id: 'existing', name: 'Updated', qualifications: [] })
      await store.updateSearch('request', { id: 'existing', name: 'Updated', qualifications: [] })
      expect(store.pages['request'].searches[0].name).toBe('Updated')
    })

    it('updates selected search if it is the one being updated', async () => {
      store.pages['request'].selectedSearch = Object.freeze({
        id: 'existing',
        name: 'Original',
        qualifications: [],
      })
      updateSearchApi.mockResolvedValueOnce({ id: 'existing', name: 'Updated', qualifications: [] })
      await store.updateSearch('request', { id: 'existing', name: 'Updated', qualifications: [] })
      expect(store.pages['request'].selectedSearch.name).toBe('Updated')
    })

    it('does not change selected search if a different search is updated', async () => {
      store.pages['request'].selectedSearch = Object.freeze({
        id: 'other',
        name: 'Other',
        qualifications: [],
      })
      updateSearchApi.mockResolvedValueOnce({ id: 'existing', name: 'Updated', qualifications: [] })
      await store.updateSearch('request', { id: 'existing', name: 'Updated', qualifications: [] })
      expect(store.pages['request'].selectedSearch.name).toBe('Other')
    })

    it('does nothing when the returned search id is not found in searches', async () => {
      updateSearchApi.mockResolvedValueOnce({
        id: 'nonexistent',
        name: 'Ghost',
        qualifications: [],
      })
      await store.updateSearch('request', { id: 'nonexistent', name: 'Ghost', qualifications: [] })
      expect(store.pages['request'].searches).toHaveLength(1)
      expect(store.pages['request'].searches[0].name).toBe('Original')
    })

    it('propagates API error when updateSearchApi rejects', async () => {
      updateSearchApi.mockRejectedValueOnce(new Error('Update failed'))
      await expect(
        store.updateSearch('request', { id: 'existing', name: 'Updated' })
      ).rejects.toThrow('Update failed')
    })

    it('updates searchCriterias when the selected search is updated with new qualifications', async () => {
      store.pages['request'].selectedSearch = Object.freeze({
        id: 'existing',
        name: 'Original',
        qualifications: [],
      })
      updateSearchApi.mockResolvedValueOnce({
        id: 'existing',
        name: 'Updated',
        qualifications: [{ field: 'status', value: 'closed' }],
      })
      await store.updateSearch('request', {
        id: 'existing',
        name: 'Updated',
        qualifications: [{ field: 'status', value: 'closed' }],
      })
      expect(store.pages['request'].searchCriterias).toEqual([{ field: 'status', value: 'closed' }])
    })
  })

  describe('removeSearch', () => {
    beforeEach(() => {
      store._ensureState('request')
      store.pages['request'].searches = [
        Object.freeze({ id: 1, name: 'All', qualifications: [] }),
        Object.freeze({ id: 2, name: 'Open', qualifications: [] }),
      ]
    })

    it('calls removeSearchApi with module name and searchId', async () => {
      removeSearchApi.mockResolvedValueOnce({})
      await store.removeSearch('request', 1)
      expect(removeSearchApi).toHaveBeenCalledWith('request', 1)
    })

    it('removes the search from the searches array', async () => {
      removeSearchApi.mockResolvedValueOnce({})
      await store.removeSearch('request', 1)
      expect(store.pages['request'].searches).toHaveLength(1)
      expect(store.pages['request'].searches[0].id).toBe(2)
    })

    it('selects first remaining search when selected search is removed', async () => {
      store.pages['request'].selectedSearch = Object.freeze({
        id: 1,
        name: 'All',
        qualifications: [],
      })
      removeSearchApi.mockResolvedValueOnce({})
      await store.removeSearch('request', 1)
      expect(store.pages['request'].selectedSearch.id).toBe(2)
    })

    it('does not change selection when a non-selected search is removed', async () => {
      store.pages['request'].selectedSearch = Object.freeze({
        id: 1,
        name: 'All',
        qualifications: [],
      })
      removeSearchApi.mockResolvedValueOnce({})
      await store.removeSearch('request', 2)
      expect(store.pages['request'].selectedSearch.id).toBe(1)
    })

    it('selects the default search by preferenceStore.defaultSearchId when selected search is removed', async () => {
      usePreferenceStore.mockReturnValue({
        myAllowedModules: [],
        defaultSearchId: vi.fn(() => 2),
      })
      store.pages['request'].searches = [
        Object.freeze({ id: 1, name: 'All', qualifications: [] }),
        Object.freeze({ id: 2, name: 'Open', qualifications: [{ field: 'status' }] }),
        Object.freeze({ id: 3, name: 'Closed', qualifications: [] }),
      ]
      store.pages['request'].selectedSearch = Object.freeze({
        id: 1,
        name: 'All',
        qualifications: [],
      })
      removeSearchApi.mockResolvedValueOnce({})
      await store.removeSearch('request', 1)
      // Should select search with id=2 because defaultSearchId returns 2
      expect(store.pages['request'].selectedSearch.id).toBe(2)
    })

    it('falls back to first search when defaultSearchId does not match any remaining search', async () => {
      usePreferenceStore.mockReturnValue({
        myAllowedModules: [],
        defaultSearchId: vi.fn(() => 999),
      })
      store.pages['request'].selectedSearch = Object.freeze({
        id: 1,
        name: 'All',
        qualifications: [],
      })
      removeSearchApi.mockResolvedValueOnce({})
      await store.removeSearch('request', 1)
      expect(store.pages['request'].selectedSearch.id).toBe(2)
    })

    it('selects undefined when all searches are removed', async () => {
      store.pages['request'].searches = [Object.freeze({ id: 1, name: 'All', qualifications: [] })]
      store.pages['request'].selectedSearch = Object.freeze({
        id: 1,
        name: 'All',
        qualifications: [],
      })
      removeSearchApi.mockResolvedValueOnce({})
      await store.removeSearch('request', 1)
      // searches[0] is undefined after removal, so selectSearch gets undefined
      expect(store.pages['request'].searchCriterias).toEqual([])
    })

    it('propagates API error when removeSearchApi rejects', async () => {
      removeSearchApi.mockRejectedValueOnce(new Error('Remove failed'))
      await expect(store.removeSearch('request', 1)).rejects.toThrow('Remove failed')
    })
  })

  describe('updateSearchCriterias', () => {
    it('updates searchCriterias for the module', () => {
      store._ensureState('request')
      store.updateSearchCriterias('request', [{ field: 'status', value: 'open' }])
      expect(store.pages['request'].searchCriterias).toEqual([{ field: 'status', value: 'open' }])
    })

    it('sets searchDirty to true', () => {
      store._ensureState('request')
      store.pages['request'].searchDirty = false
      store.updateSearchCriterias('request', [{ field: 'status' }])
      expect(store.pages['request'].searchDirty).toBe(true)
    })

    it('initializes module state if not existing', () => {
      store.updateSearchCriterias('problem', [{ field: 'priority' }])
      expect(store.pages['problem']).toBeDefined()
      expect(store.pages['problem'].searchCriterias).toEqual([{ field: 'priority' }])
    })
  })

  describe('destroy', () => {
    it('removes the module from pages', () => {
      store._ensureState('request')
      expect(store.pages['request']).toBeDefined()
      store.destroy('request')
      expect(store.pages['request']).toBeUndefined()
    })

    it('does nothing when module does not exist', () => {
      expect(() => store.destroy('nonexistent')).not.toThrow()
    })
  })

  describe('destroyAll', () => {
    it('clears all pages', () => {
      store._ensureState('request')
      store._ensureState('problem')
      store.destroyAll()
      expect(store.pages).toEqual({})
    })
  })

  describe('setPageData', () => {
    it('sets pageData for the module', () => {
      store.setPageData('request', { page: 1, total: 100 })
      expect(store.pages['request'].pageData).toEqual({ page: 1, total: 100 })
    })

    it('initializes module state if not existing', () => {
      expect(store.pages['problem']).toBeUndefined()
      store.setPageData('problem', { page: 2 })
      expect(store.pages['problem']).toBeDefined()
      expect(store.pages['problem'].pageData).toEqual({ page: 2 })
    })
  })

  describe('setDirty', () => {
    it('sets searchDirty to given value', () => {
      store._ensureState('request')
      store.setDirty('request', true)
      expect(store.pages['request'].searchDirty).toBe(true)
      store.setDirty('request', false)
      expect(store.pages['request'].searchDirty).toBe(false)
    })

    it('initializes module state if not existing', () => {
      store.setDirty('problem', true)
      expect(store.pages['problem']).toBeDefined()
      expect(store.pages['problem'].searchDirty).toBe(true)
    })
  })

  describe('fetchOnce', () => {
    it('fetches when the module has no saved searches yet', async () => {
      getSavedSearchApi.mockResolvedValueOnce([{ id: 1, name: 'All', qualifications: [] }])
      await store.fetchOnce('request')
      expect(getSavedSearchApi).toHaveBeenCalledTimes(1)
    })

    it('keeps the applied search criteria once searches are loaded', async () => {
      getSavedSearchApi.mockResolvedValueOnce([{ id: 1, name: 'All', qualifications: [] }])
      await store.fetchOnce('request')
      store.updateSearchCriterias('request', [{ paramName: 'name', value: 'net' }])

      await store.fetchOnce('request')

      expect(getSavedSearchApi).toHaveBeenCalledTimes(1)
      expect(store.pages.request.searchCriterias).toEqual([{ paramName: 'name', value: 'net' }])
    })
  })

  describe('fetch', () => {
    it('calls getSavedSearchApi for allowed modules', async () => {
      getSavedSearchApi.mockResolvedValueOnce([{ id: 1, name: 'All', qualifications: [] }])
      await store.fetch('request')
      expect(getSavedSearchApi).toHaveBeenCalledWith('request', undefined, undefined, undefined)
    })

    it('does not call getSavedSearchApi for non-allowed modules', async () => {
      await store.fetch('unknown_module_xyz')
      expect(getSavedSearchApi).not.toHaveBeenCalled()
    })

    // Regression: an early return left the module with no state at all, so
    // getPageProperty fell back to defaultState.loading === true forever. List pages
    // with `immediate: false` only fetch once FlotoSearchSelector sees loading flip to
    // false, so they hung on the skeleton indefinitely.
    it('settles loading to false for non-allowed modules instead of leaving it stuck', async () => {
      await store.fetch('unknown_module_xyz')
      expect(store.getPageProperty('unknown_module_xyz', 'loading')).toBe(false)
    })

    it('does not call getSavedSearchApi on the portal and settles loading to false', async () => {
      isPortalLogin.mockReturnValueOnce(true)
      await store.fetch('request')
      expect(getSavedSearchApi).not.toHaveBeenCalled()
      expect(store.getPageProperty('request', 'loading')).toBe(false)
    })

    it('calls getSavedSearchApi for a technician login', async () => {
      isPortalLogin.mockReturnValueOnce(false)
      await store.fetch('request')
      expect(getSavedSearchApi).toHaveBeenCalledWith('request', undefined, undefined, undefined)
    })

    it('sets loading to false after fetch completes', async () => {
      getSavedSearchApi.mockResolvedValueOnce([])
      await store.fetch('request')
      expect(store.pages['request'].loading).toBe(false)
    })

    it('creates default All search when API returns empty array', async () => {
      getSavedSearchApi.mockResolvedValueOnce([])
      await store.fetch('request')
      expect(store.pages['request'].searches).toHaveLength(1)
      expect(store.pages['request'].searches[0].name).toBe('All')
    })

    it('sets loading to false even when fetch fails', async () => {
      getSavedSearchApi.mockRejectedValueOnce(new Error('Network error'))
      await store.fetch('request')
      expect(store.pages['request'].loading).toBe(false)
    })

    it('creates default All search when API returns null/falsy data', async () => {
      getSavedSearchApi.mockResolvedValueOnce(null)
      await store.fetch('request')
      expect(store.pages['request'].searches).toHaveLength(1)
      expect(store.pages['request'].searches[0].name).toBe('All')
      expect(store.pages['request'].searches[0].id).toBe('default-all')
    })

    it('stores actual searches from API when data is returned', async () => {
      const mockSearches = [
        { id: 10, name: 'All', qualifications: [] },
        { id: 20, name: 'Open Tickets', qualifications: [{ field: 'status', value: 'open' }] },
      ]
      getSavedSearchApi.mockResolvedValueOnce(mockSearches)
      await store.fetch('request')
      expect(store.pages['request'].searches).toHaveLength(2)
      expect(store.pages['request'].searches[0].id).toBe(10)
      expect(store.pages['request'].searches[1].id).toBe(20)
    })

    it('selects the search matching defaultSearchId from preferences', async () => {
      usePreferenceStore.mockReturnValue({
        myAllowedModules: [],
        defaultSearchId: vi.fn(() => 20),
      })
      const mockSearches = [
        { id: 10, name: 'All', qualifications: [] },
        { id: 20, name: 'Open', qualifications: [{ field: 'status' }] },
      ]
      getSavedSearchApi.mockResolvedValueOnce(mockSearches)
      await store.fetch('request')
      expect(store.pages['request'].selectedSearch.id).toBe(20)
      expect(store.pages['request'].searchCriterias).toEqual([{ field: 'status' }])
    })

    it('selects the first search when defaultSearchId does not match any search', async () => {
      usePreferenceStore.mockReturnValue({
        myAllowedModules: [],
        defaultSearchId: vi.fn(() => 999),
      })
      const mockSearches = [
        { id: 10, name: 'All', qualifications: [] },
        { id: 20, name: 'Open', qualifications: [] },
      ]
      getSavedSearchApi.mockResolvedValueOnce(mockSearches)
      await store.fetch('request')
      expect(store.pages['request'].selectedSearch.id).toBe(10)
    })

    it('sets error state when API call fails', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      getSavedSearchApi.mockRejectedValueOnce(new Error('Server error'))
      await store.fetch('request')
      expect(store.pages['request'].searches).toEqual([])
      expect(store.pages['request'].selectedSearch).toEqual({})
      expect(store.pages['request'].searchCriterias).toEqual([])
      expect(store.pages['request'].loading).toBe(false)
      consoleSpy.mockRestore()
    })

    it('logs error message when API call fails', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      getSavedSearchApi.mockRejectedValueOnce(new Error('Server error'))
      await store.fetch('request')
      expect(consoleSpy).toHaveBeenCalledWith(
        'Failed to fetch searches for request:',
        expect.any(Error)
      )
      consoleSpy.mockRestore()
    })

    it('passes params to getSavedSearchApi', async () => {
      getSavedSearchApi.mockResolvedValueOnce([])
      await store.fetch('request', { customParam: 'value' })
      expect(getSavedSearchApi).toHaveBeenCalledWith('request', undefined, undefined, {
        customParam: 'value',
      })
    })

    it('freezes each search in the searches array', async () => {
      getSavedSearchApi.mockResolvedValueOnce([{ id: 1, name: 'All', qualifications: [] }])
      await store.fetch('request')
      expect(Object.isFrozen(store.pages['request'].searches[0])).toBe(true)
    })

    it('freezes the selectedSearch', async () => {
      getSavedSearchApi.mockResolvedValueOnce([{ id: 1, name: 'All', qualifications: [] }])
      await store.fetch('request')
      expect(Object.isFrozen(store.pages['request'].selectedSearch)).toBe(true)
    })

    it('sets searchCriterias from the selected search qualifications', async () => {
      getSavedSearchApi.mockResolvedValueOnce([
        { id: 1, name: 'All', qualifications: [{ field: 'type', value: 'request' }] },
      ])
      await store.fetch('request')
      expect(store.pages['request'].searchCriterias).toEqual([{ field: 'type', value: 'request' }])
    })

    it('sets searchCriterias to empty when selected search has no qualifications', async () => {
      getSavedSearchApi.mockResolvedValueOnce([{ id: 1, name: 'All' }])
      await store.fetch('request')
      expect(store.pages['request'].searchCriterias).toEqual([])
    })
  })

  describe('setListFilters', () => {
    it('stores a copy of the filters', () => {
      const filters = { searchTerm: 'vpn', filterType: 'archived' }
      store.setListFilters('list:admin.roles', filters)

      expect(store.getPageProperty('list:admin.roles', 'listFilters')).toEqual(filters)

      // A later mutation of the caller's object must not leak into the store.
      filters.searchTerm = 'mutated'
      expect(store.getPageProperty('list:admin.roles', 'listFilters').searchTerm).toBe('vpn')
    })

    it('creates the page state for an unknown key', () => {
      store.setListFilters('list:brand-new', { searchTerm: 'a' })
      expect(store.pages['list:brand-new'].listFilters).toEqual({ searchTerm: 'a' })
    })

    it('treats a missing filters argument as empty', () => {
      store.setListFilters('technician')
      expect(store.pages['technician'].listFilters).toEqual({})
    })

    it('defaults to an empty object for a key that was never written', () => {
      expect(store.getPageProperty('never-written', 'listFilters')).toEqual({})
    })

    it('is not touched by selectSearch', () => {
      store.setListFilters('technician', { filterType: 'archived' })
      store.selectSearch('technician', { id: 9, qualifications: [{ field: 'name' }] })

      expect(store.pages['technician'].listFilters).toEqual({ filterType: 'archived' })
    })
  })

  describe('reset', () => {
    it('resets to default search and clears list ids and page data', () => {
      store._ensureState('request')
      store.pages['request'].searches = [
        Object.freeze({ id: 1, name: 'All', qualifications: [] }),
        Object.freeze({ id: 2, name: 'Open', qualifications: [{ field: 'status' }] }),
      ]
      store.pages['request'].selectedSearch = Object.freeze({
        id: 2,
        name: 'Open',
        qualifications: [{ field: 'status' }],
      })
      store.pages['request'].currentListIds = [1, 2, 3]
      store.pages['request'].pageData = { page: 5 }
      store.pages['request'].searchDirty = true
      store.pages['request'].listFilters = { filterType: 'archived' }

      store.reset('request')

      expect(store.pages['request'].selectedSearch.id).toBe(1) // first search
      expect(store.pages['request'].currentListIds).toEqual([])
      expect(store.pages['request'].pageData).toEqual({})
      expect(store.pages['request'].searchDirty).toBe(false)
      expect(store.pages['request'].listFilters).toEqual({})
    })

    it('selects search matching defaultSearchId on reset', () => {
      usePreferenceStore.mockReturnValue({
        myAllowedModules: [],
        defaultSearchId: vi.fn(() => 2),
      })
      store._ensureState('request')
      store.pages['request'].searches = [
        Object.freeze({ id: 1, name: 'All', qualifications: [] }),
        Object.freeze({ id: 2, name: 'Open', qualifications: [{ field: 'status' }] }),
      ]
      store.pages['request'].selectedSearch = Object.freeze({
        id: 1,
        name: 'All',
        qualifications: [],
      })

      store.reset('request')

      expect(store.pages['request'].selectedSearch.id).toBe(2)
      expect(store.pages['request'].searchCriterias).toEqual([{ field: 'status' }])
    })

    it('falls back to first search when defaultSearchId does not match on reset', () => {
      usePreferenceStore.mockReturnValue({
        myAllowedModules: [],
        defaultSearchId: vi.fn(() => 999),
      })
      store._ensureState('request')
      store.pages['request'].searches = [Object.freeze({ id: 1, name: 'All', qualifications: [] })]

      store.reset('request')

      expect(store.pages['request'].selectedSearch.id).toBe(1)
    })

    it('clears sessionStorage listIds on reset', () => {
      store._ensureState('request')
      store.pages['request'].searches = [Object.freeze({ id: 1, name: 'All', qualifications: [] })]
      sessionStorage.setItem('page_request_listIds', JSON.stringify([1, 2, 3]))

      store.reset('request')

      const stored = sessionStorage.getItem('page_request_listIds')
      expect(JSON.parse(stored)).toEqual([])
    })
  })

  // ── Additional coverage ──

  describe('_ensureState additional cases', () => {
    it('creates proper default structure with all expected keys', () => {
      store._ensureState('change')
      const page = store.pages['change']
      expect(page).toHaveProperty('loading', true)
      expect(page).toHaveProperty('searches')
      expect(page).toHaveProperty('selectedSearch')
      expect(page).toHaveProperty('searchCriterias')
      expect(page).toHaveProperty('searchDirty', false)
      expect(page).toHaveProperty('currentListIds')
      expect(page).toHaveProperty('pageData')
      expect(Array.isArray(page.searches)).toBe(true)
      expect(Array.isArray(page.searchCriterias)).toBe(true)
      expect(Array.isArray(page.currentListIds)).toBe(true)
    })

    it('creates independent state for different modules', () => {
      store._ensureState('request')
      store._ensureState('problem')
      store.pages['request'].loading = false
      store.pages['request'].searchDirty = true

      expect(store.pages['problem'].loading).toBe(true)
      expect(store.pages['problem'].searchDirty).toBe(false)
    })
  })

  describe('selectSearch additional cases', () => {
    it('updates searchCriterias to qualifications of the new search', () => {
      store._ensureState('request')
      store.pages['request'].searchCriterias = [{ field: 'old' }]
      const search = {
        id: 5,
        name: 'Priority',
        qualifications: [
          { field: 'priority', value: 'high' },
          { field: 'status', value: 'open' },
        ],
      }
      store.selectSearch('request', search)
      expect(store.pages['request'].searchCriterias).toEqual([
        { field: 'priority', value: 'high' },
        { field: 'status', value: 'open' },
      ])
    })

    it('resets searchDirty even when it was already false', () => {
      store._ensureState('request')
      store.pages['request'].searchDirty = false
      store.selectSearch('request', { id: 1, qualifications: [] })
      expect(store.pages['request'].searchDirty).toBe(false)
    })
  })

  describe('getNextItemId / getPreviousItemId edge cases', () => {
    it('getNextItemId returns undefined for single-item list when querying that item', () => {
      store.setListIds('request', [42])
      expect(store.getNextItemId('request', 42)).toBeUndefined()
    })

    it('getPreviousItemId returns undefined for single-item list when querying that item', () => {
      store.setListIds('request', [42])
      expect(store.getPreviousItemId('request', 42)).toBeUndefined()
    })

    it('getNextItemId returns the correct next item from a larger list', () => {
      store.setListIds('request', [10, 20, 30, 40, 50])
      expect(store.getNextItemId('request', 30)).toBe(40)
    })

    it('getPreviousItemId returns the correct previous item from a larger list', () => {
      store.setListIds('request', [10, 20, 30, 40, 50])
      expect(store.getPreviousItemId('request', 30)).toBe(20)
    })

    it('getNextItemId returns second item when querying first item', () => {
      store.setListIds('request', [100, 200, 300])
      expect(store.getNextItemId('request', 100)).toBe(200)
    })

    it('getPreviousItemId returns second-to-last when querying last item', () => {
      store.setListIds('request', [100, 200, 300])
      expect(store.getPreviousItemId('request', 300)).toBe(200)
    })
  })

  describe('setListIds and pagination', () => {
    it('overwrites previous list ids', () => {
      store.setListIds('request', [1, 2, 3])
      store.setListIds('request', [10, 20])
      expect(store.pages['request'].currentListIds).toEqual([10, 20])
    })

    it('updates sessionStorage when overwriting', () => {
      store.setListIds('request', [1, 2, 3])
      store.setListIds('request', [10, 20])
      const stored = JSON.parse(sessionStorage.getItem('page_request_listIds'))
      expect(stored).toEqual([10, 20])
    })

    it('can set empty list', () => {
      store.setListIds('request', [1, 2, 3])
      store.setListIds('request', [])
      expect(store.pages['request'].currentListIds).toEqual([])
      expect(JSON.parse(sessionStorage.getItem('page_request_listIds'))).toEqual([])
    })

    it('getNextItemId works immediately after setListIds', () => {
      store.setListIds('problem', [5, 10, 15])
      expect(store.getNextItemId('problem', 5)).toBe(10)
      expect(store.getNextItemId('problem', 10)).toBe(15)
      expect(store.getNextItemId('problem', 15)).toBeUndefined()
    })

    it('getPreviousItemId works immediately after setListIds', () => {
      store.setListIds('problem', [5, 10, 15])
      expect(store.getPreviousItemId('problem', 5)).toBeUndefined()
      expect(store.getPreviousItemId('problem', 10)).toBe(5)
      expect(store.getPreviousItemId('problem', 15)).toBe(10)
    })
  })

  describe('cross-module state isolation', () => {
    it('operations on one module do not affect another', () => {
      store._ensureState('request')
      store._ensureState('problem')

      store.setListIds('request', [1, 2, 3])
      store.pages['request'].loading = false
      store.updateSearchCriterias('request', [{ field: 'status' }])

      expect(store.pages['problem'].currentListIds).toEqual([])
      expect(store.pages['problem'].loading).toBe(true)
      expect(store.pages['problem'].searchCriterias).toEqual([])
      expect(store.pages['problem'].searchDirty).toBe(false)
    })

    it('destroy only removes specified module', () => {
      store._ensureState('request')
      store._ensureState('problem')
      store._ensureState('change')

      store.destroy('problem')

      expect(store.pages['request']).toBeDefined()
      expect(store.pages['problem']).toBeUndefined()
      expect(store.pages['change']).toBeDefined()
    })

    it('destroyAll removes all modules', () => {
      store._ensureState('request')
      store._ensureState('problem')
      store._ensureState('change')

      store.destroyAll()

      expect(Object.keys(store.pages)).toHaveLength(0)
    })
  })

  describe('sessionStorage sync', () => {
    it('setListIds persists to sessionStorage and getPageProperty reads it back', () => {
      store.setListIds('request', [100, 200, 300])

      // Create a fresh store to simulate page reload reading from sessionStorage
      const pinia2 = createPinia()
      setActivePinia(pinia2)
      const store2 = usePageStore()

      // getPageProperty should find it in sessionStorage since pages['request'] doesn't exist
      expect(store2.getPageProperty('request', 'currentListIds')).toEqual([100, 200, 300])
    })

    it('_ensureState reads currentListIds from sessionStorage on first access', () => {
      sessionStorage.setItem('page_change_listIds', JSON.stringify([7, 8, 9]))

      const pinia2 = createPinia()
      setActivePinia(pinia2)
      const store2 = usePageStore()
      store2._ensureState('change')

      expect(store2.pages['change'].currentListIds).toEqual([7, 8, 9])
    })

    it('getNextItemId falls back to sessionStorage for a module with no state', () => {
      sessionStorage.setItem('page_problem_listIds', JSON.stringify([10, 20, 30]))

      const pinia2 = createPinia()
      setActivePinia(pinia2)
      const store2 = usePageStore()

      expect(store2.getNextItemId('problem', 10)).toBe(20)
      expect(store2.getNextItemId('problem', 30)).toBeUndefined()
    })

    it('getPreviousItemId falls back to sessionStorage for a module with no state', () => {
      sessionStorage.setItem('page_problem_listIds', JSON.stringify([10, 20, 30]))

      const pinia2 = createPinia()
      setActivePinia(pinia2)
      const store2 = usePageStore()

      expect(store2.getPreviousItemId('problem', 20)).toBe(10)
      expect(store2.getPreviousItemId('problem', 10)).toBeUndefined()
    })
  })

  describe('fetch edge cases', () => {
    it('allows fetching task module even if not in availableModules', async () => {
      const { useLicenseStore } = await import('@state/license/licenseStore')
      useLicenseStore.mockReturnValue({
        availableModules: ['request'],
      })
      getSavedSearchApi.mockResolvedValueOnce([{ id: 1, name: 'All Tasks', qualifications: [] }])
      await store.fetch('task')
      expect(getSavedSearchApi).toHaveBeenCalledWith('task', undefined, undefined, undefined)
      expect(store.pages['task'].searches).toHaveLength(1)
    })

    it('allows fetching requester module', async () => {
      const { useLicenseStore } = await import('@state/license/licenseStore')
      useLicenseStore.mockReturnValue({
        availableModules: ['request'],
      })
      getSavedSearchApi.mockResolvedValueOnce([])
      await store.fetch('requester')
      expect(getSavedSearchApi).toHaveBeenCalled()
    })

    it('allows fetching technician module', async () => {
      const { useLicenseStore } = await import('@state/license/licenseStore')
      useLicenseStore.mockReturnValue({
        availableModules: ['request'],
      })
      getSavedSearchApi.mockResolvedValueOnce([])
      await store.fetch('technician')
      expect(getSavedSearchApi).toHaveBeenCalled()
    })

    it('sets selectedSearch to empty object when searches array is empty after error', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      getSavedSearchApi.mockRejectedValueOnce(new Error('fail'))
      await store.fetch('request')
      expect(store.pages['request'].selectedSearch).toEqual({})
      consoleSpy.mockRestore()
    })
  })
})
