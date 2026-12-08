import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/arr', () => ({
  searchList: vi.fn((list, query) =>
    list.filter((i) => (i.name || '').toLowerCase().includes(query.toLowerCase()))
  ),
}))

vi.mock('@state/page/helpers', () => ({
  usePageComputed: vi.fn(() => ({})),
  usePageMethods: vi.fn(() => ({})),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    defaultSearchId: { value: undefined },
  })),
  usePreferenceMethods: vi.fn(() => ({
    updateModulePreference: vi.fn().mockResolvedValue({}),
  })),
}))

vi.mock('@utils/keyevents', () => ({
  keyEvents: { SPACE: ' ' },
}))

import SearchSelector from '../_base-search-selector.vue'
import { usePageComputed, usePageMethods } from '@state/page/helpers'
import { usePreferenceComputed } from '@state/preference/helpers'

describe('FlotoSearchSelector', () => {
  let wrapper

  const factory = (props = {}) => {
    return shallowMount(SearchSelector, {
      props: {
        moduleName: 'request',
        ...props,
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  // ── Rendering ──
  describe('rendering', () => {
    it('renders without errors', () => {
      wrapper = factory()
      expect(wrapper.exists()).toBe(true)
    })

    it('has component name FlotoSearchSelector', () => {
      wrapper = factory()
      expect(wrapper.vm.$options.name).toBe('FlotoSearchSelector')
    })

    it('renders search-selector class', () => {
      wrapper = factory()
      expect(wrapper.find('.search-selector').exists()).toBe(true)
    })
  })

  // ── Props defaults ──
  describe('props defaults', () => {
    it('excludeArchivedSpamQual defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('excludeArchivedSpamQual')).toBe(false)
    })

    it('allowPin defaults to true', () => {
      wrapper = factory()
      expect(wrapper.props('allowPin')).toBe(true)
    })

    it('persistSearch defaults to true', () => {
      wrapper = factory()
      expect(wrapper.props('persistSearch')).toBe(true)
    })

    it('availableSearches defaults to empty array', () => {
      wrapper = factory()
      expect(wrapper.props('availableSearches')).toEqual([])
    })

    it('value defaults to undefined', () => {
      wrapper = factory()
      expect(wrapper.props('value')).toBeUndefined()
    })

    it('filterFn defaults to undefined', () => {
      wrapper = factory()
      expect(wrapper.props('filterFn')).toBeUndefined()
    })
  })

  // ── options computed ──
  describe('options computed', () => {
    it('uses availableSearches when store is empty', () => {
      const searches = [
        { id: 1, name: 'Open', key: 1 },
        { id: 2, name: 'Closed', key: 2 },
      ]
      wrapper = factory({ availableSearches: searches })
      expect(wrapper.vm.options.length).toBe(2)
    })

    it('filters archived/spam when excludeArchivedSpamQual is true', () => {
      const searches = [
        { id: 1, name: 'Open', systemName: 'open' },
        { id: 2, name: 'Archive', systemName: 'archive_requests' },
        { id: 3, name: 'Spam', systemName: 'spam_requests' },
      ]
      wrapper = factory({
        availableSearches: searches,
        excludeArchivedSpamQual: true,
      })
      expect(wrapper.vm.options.length).toBe(1)
      expect(wrapper.vm.options[0].name).toBe('Open')
    })

    it('filters by filterFn when provided', () => {
      const searches = [
        { id: 1, name: 'Open' },
        { id: 2, name: 'Closed' },
      ]
      const filterFn = (item) => item.name === 'Open'
      wrapper = factory({ availableSearches: searches, filterFn })
      expect(wrapper.vm.options.length).toBe(1)
      expect(wrapper.vm.options[0].name).toBe('Open')
    })

    it('ensures each item has a key property', () => {
      const searches = [{ id: 1, name: 'Open' }]
      wrapper = factory({ availableSearches: searches })
      expect(wrapper.vm.options[0].key).toBe(1)
    })
  })

  // ── selectedSearch computed ──
  describe('selectedSearch computed', () => {
    it('returns first option as fallback', () => {
      const searches = [{ id: 1, name: 'Open' }]
      wrapper = factory({ availableSearches: searches })
      expect(wrapper.vm.selectedSearch.name).toBe('Open')
    })

    it('returns empty object when no options', () => {
      wrapper = factory()
      expect(wrapper.vm.selectedSearch).toEqual({})
    })
  })

  // ── handleDropdownShow/Hide ──
  describe('handleDropdownShow/Hide', () => {
    it('handleDropdownShow clears searchQuery', () => {
      wrapper = factory()
      wrapper.vm.searchQuery = 'test'
      wrapper.vm.handleDropdownShow()
      expect(wrapper.vm.searchQuery).toBe('')
    })

    it('handleDropdownHide clears searchQuery', () => {
      wrapper = factory()
      wrapper.vm.searchQuery = 'test'
      wrapper.vm.handleDropdownHide()
      expect(wrapper.vm.searchQuery).toBe('')
    })
  })

  // ── handleChange ──
  describe('handleChange', () => {
    it('emits change when persistSearch is false', async () => {
      const searches = [
        { id: 1, name: 'Open', key: 1 },
        { id: 2, name: 'Closed', key: 2 },
      ]
      wrapper = factory({
        availableSearches: searches,
        persistSearch: false,
      })

      wrapper.vm.handleChange(1)
      // Should emit change via nextTick
      await wrapper.vm.$nextTick()
      const changeEvents = wrapper.emitted('change')
      expect(changeEvents).toBeTruthy()
    })
  })

  // ── Bug 45432: mount-time selection fallback ──
  // The selector used to re-select the first option on every mount whenever the pinned
  // search was not in the list. Remounting on back-navigation therefore overwrote the
  // store selection and wiped the searchCriterias the user had applied.
  describe('mount-time selection fallback', () => {
    const searches = [
      { id: 1, name: 'Open', key: 1 },
      { id: 2, name: 'Closed', key: 2 },
    ]
    let selectSearchSpy

    const setStore = (selectedSearch) => {
      selectSearchSpy = vi.fn()
      usePageComputed.mockReturnValue({
        requestSearches: () => searches,
        requestSelectedSearch: () => selectedSearch,
        requestLoading: () => false,
      })
      usePageMethods.mockReturnValue({ requestSelectSearch: selectSearchSpy })
      // No pinned search — the case the old `!opts.find(o => o.id === pinnedSearch)`
      // guard always treated as "nothing selected".
      usePreferenceComputed.mockReturnValue({ defaultSearchId: { value: undefined } })
    }

    afterEach(() => {
      usePageComputed.mockReturnValue({})
      usePageMethods.mockReturnValue({})
      usePreferenceComputed.mockReturnValue({ defaultSearchId: { value: undefined } })
    })

    it('keeps the store selection instead of re-selecting the first option', () => {
      setStore({ id: 2, name: 'Closed' })
      wrapper = factory()
      expect(selectSearchSpy).not.toHaveBeenCalled()
    })

    it('keeps an explicit value prop instead of re-selecting the first option', () => {
      setStore({})
      wrapper = factory({ value: { id: 2, name: 'Closed' } })
      expect(selectSearchSpy).not.toHaveBeenCalled()
    })

    it('selects the first option when nothing is selected', () => {
      setStore({})
      wrapper = factory()
      expect(selectSearchSpy).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }))
    })

    it('selects the first option when the stored selection is no longer in the list', () => {
      setStore({ id: 99, name: 'Deleted search' })
      wrapper = factory()
      expect(selectSearchSpy).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }))
    })

    it('does not select anything when there are no options', () => {
      selectSearchSpy = vi.fn()
      usePageComputed.mockReturnValue({
        requestSearches: () => [],
        requestSelectedSearch: () => ({}),
        requestLoading: () => false,
      })
      usePageMethods.mockReturnValue({ requestSelectSearch: selectSearchSpy })
      wrapper = factory()
      expect(selectSearchSpy).not.toHaveBeenCalled()
    })
  })

  // ── Confirm modal ──
  describe('confirm modal', () => {
    it('showDeleteConfirmModalFor starts at 0', () => {
      wrapper = factory()
      expect(wrapper.vm.showDeleteConfirmModalFor).toBe(0)
    })
  })
})
