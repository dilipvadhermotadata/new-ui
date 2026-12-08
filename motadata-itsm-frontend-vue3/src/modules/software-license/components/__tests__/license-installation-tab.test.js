/**
 * Test type: Component
 * Covers: components/license-installation-tab.vue — filter handling, fetch wiring
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const refreshSpy = vi.hoisted(() => vi.fn())

vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: {
    name: 'AssetSelectionList',
    template: '<div><slot name="search-selector" /><slot name="no-data" /></div>',
    methods: {
      refresh: (...a) => refreshSpy(...a),
    },
  },
}))

vi.mock('../../software-license-api', () => ({
  searchSoftwareLicenseInstallationApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

import LicenseInstallationTab from '../license-installation-tab.vue'
import { searchSoftwareLicenseInstallationApi } from '../../software-license-api'

describe('LicenseInstallationTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  function createWrapper(props = {}) {
    return shallowMount(LicenseInstallationTab, {
      props: { resource: { id: 1 }, resourceId: 7, ...props },
    })
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('initializes filterType as "none"', () => {
    expect(createWrapper().vm.filterType).toBe('none')
  })

  it('exposes 3 filter options (all, license, unlicense)', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.filterOptions).toHaveLength(3)
    expect(wrapper.vm.filterOptions.map((o) => o.key)).toEqual(['none', 'license', 'unlicense'])
  })

  it('handleFilterChange updates filterType', async () => {
    // Use mount so that AssetSelectionList stub's ref is wired up
    const { mount } = await import('@vue/test-utils')
    const wrapper = mount(LicenseInstallationTab, {
      props: { resource: { id: 1 }, resourceId: 7 },
    })
    wrapper.vm.handleFilterChange({ key: 'license' })
    expect(wrapper.vm.filterType).toBe('license')
    // Flush the queued microtask
    await Promise.resolve()
    await Promise.resolve()
  })

  it('fetchAssetFn calls api with resourceId, criterias, and filter param', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.fetchAssetFn(null, { quals: [] }, 10, 0)
    expect(searchSoftwareLicenseInstallationApi).toHaveBeenCalledWith(7, { quals: [] }, 10, 0, {
      filter: 'none',
    })
  })

  // Cards carry the row checkbox too, so the switch stays for every filter.
  it('offers card view for every filter, unlicensed included', async () => {
    // mount, not shallowMount: handleFilterChange refreshes through the list ref.
    const wrapper = mount(LicenseInstallationTab, {
      props: { resource: { id: 1 }, resourceId: 7 },
    })
    const list = () => wrapper.findComponent({ name: 'AssetSelectionList' })
    expect(list().attributes()).toHaveProperty('card-view')
    expect(list().attributes('view-mode')).toBe('list')
    expect(wrapper.findComponent({ name: 'ViewModeToggle' }).exists()).toBe(true)
    wrapper.vm.handleFilterChange({ key: 'unlicense' })
    await wrapper.vm.$nextTick()
    expect(list().attributes()).toHaveProperty('card-view')
    expect(list().attributes('selectable')).toBe('true')
    expect(wrapper.findComponent({ name: 'ViewModeToggle' }).exists()).toBe(true)
  })

  describe('filter dropdown', () => {
    const dropdown = {
      MDropdown: {
        name: 'MDropdown',
        template: '<div class="dd"><slot name="trigger" /></div>',
      },
    }
    const mountFull = () =>
      mount(LicenseInstallationTab, {
        props: { resource: { id: 1 }, resourceId: 7 },
        global: { stubs: dropdown },
      })

    it('labels the trigger "all" until a filter is chosen, then the option text', async () => {
      const wrapper = mountFull()
      expect(wrapper.find('#all-btn').text()).toBe('all')
      wrapper.findComponent({ name: 'MDropdown' }).vm.$emit('change', { key: 'license' })
      await flushPromises()
      expect(wrapper.vm.filterType).toBe('license')
      expect(wrapper.find('#all-btn').text()).toBe('asset_enum.licensed')
    })

    it('refreshes the list after a filter change and forwards the filter to the api', async () => {
      const wrapper = mountFull()
      wrapper.findComponent({ name: 'MDropdown' }).vm.$emit('change', { key: 'unlicense' })
      await flushPromises()
      expect(refreshSpy).toHaveBeenCalledTimes(1)
      await wrapper.vm.fetchAssetFn(null, { quals: [] }, 5, 0)
      expect(searchSoftwareLicenseInstallationApi).toHaveBeenCalledWith(7, { quals: [] }, 5, 0, {
        filter: 'unlicense',
      })
    })

    it('re-emits refresh with the allocation scope and renders the empty state', () => {
      const wrapper = mountFull()
      wrapper.findComponent({ name: 'AssetSelectionList' }).vm.$emit('refresh')
      expect(wrapper.emitted('refresh')[0]).toEqual([['allocation']])
      expect(wrapper.findComponent({ name: 'DetailEmptyState' }).exists()).toBe(true)
    })
  })
})
