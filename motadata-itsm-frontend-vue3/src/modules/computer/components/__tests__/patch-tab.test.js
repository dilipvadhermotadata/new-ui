/**
 * Test type: Component
 * Covers: components/patch-tab.vue — patch list rendering, fetch, filters
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@components/item-selection-list/patch-list.vue', () => ({
  default: {
    name: 'PatchSelectionList',
    template: '<div class="stub-PatchSelectionList"></div>',
    props: [
      'mode',
      'searchable',
      'fetchFn',
      'showNoData',
      'agentIds',
      'selectable',
      'allowBulkAction',
      'computerId',
      'emptySubtitle',
    ],
  },
}))

vi.mock('@modules/patch/patch-api', () => ({
  searchPatchBasedOnComputerApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

import PatchTab from '../patch-tab.vue'
import { searchPatchBasedOnComputerApi } from '@modules/patch/patch-api'

describe('PatchTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const defaultProps = {
    resource: { id: 1, platform: 'windows' },
    resourceId: 1,
  }

  function createWrapper(props = {}) {
    return shallowMount(PatchTab, {
      props: { ...defaultProps, ...props },
    })
  }

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has three tabs: missing, installed, ignored', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.tabs).toHaveLength(3)
    expect(wrapper.vm.tabs.map((t) => t.key)).toEqual(['missing', 'installed', 'ignored'])
  })

  it('words the empty state for the active missing/installed/ignored tab', async () => {
    const wrapper = createWrapper()
    const list = () => wrapper.findComponent({ name: 'PatchSelectionList' })
    expect(list().props('emptySubtitle')).toBe('no_missing_patches_subtitle')
    wrapper.vm.currentTab = 'installed'
    await wrapper.vm.$nextTick()
    expect(list().props('emptySubtitle')).toBe('no_installed_patches_subtitle')
  })

  it('defaults to missing tab', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.currentTab).toBe('missing')
  })

  it('isInstalledTab is true when platform is not mac and tab is not installed', () => {
    const wrapper = createWrapper()
    // default: platform=windows, currentTab=missing
    expect(wrapper.vm.isInstalledTab).toBe(true)
  })

  it('isInstalledTab is false when platform is mac', () => {
    const wrapper = createWrapper({
      resource: { id: 1, platform: 'mac' },
    })
    expect(wrapper.vm.isInstalledTab).toBe(false)
  })

  it('isInstalledTab is false when currentTab is installed (for windows)', async () => {
    const wrapper = createWrapper()
    wrapper.vm.currentTab = 'installed'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.isInstalledTab).toBe(false)
  })

  it('fills the pill count from the list fetch total when unfiltered', async () => {
    searchPatchBasedOnComputerApi.mockResolvedValueOnce({ items: [], total: 3 })
    const wrapper = createWrapper()
    await wrapper.vm.getPatchList({}, null, 25, 0)
    await flushPromises()
    expect(wrapper.vm.tabs.find((t) => t.key === 'missing').count).toBe(3)
  })

  it('does not update the count when a search qual narrows the result', async () => {
    searchPatchBasedOnComputerApi.mockResolvedValueOnce({ items: [], total: 1 })
    const wrapper = createWrapper()
    await wrapper.vm.getPatchList({}, { quals: [{ field: 'name' }] }, 25, 0)
    await flushPromises()
    expect(wrapper.vm.tabs.find((t) => t.key === 'missing').count).toBe(0)
  })

  it('does not update the count when a category filter is selected', async () => {
    searchPatchBasedOnComputerApi.mockResolvedValueOnce({ items: [], total: 1 })
    const wrapper = createWrapper()
    wrapper.vm.selectedCategory = 'security'
    await wrapper.vm.$nextTick()
    await wrapper.vm.getPatchList({}, null, 25, 0)
    await flushPromises()
    expect(wrapper.vm.tabs.find((t) => t.key === 'missing').count).toBe(0)
  })

  it('getPatchList calls searchPatchBasedOnComputerApi with correct params', () => {
    const wrapper = createWrapper()
    wrapper.vm.getPatchList({}, null, 25, 0)
    expect(searchPatchBasedOnComputerApi).toHaveBeenCalledWith(
      1,
      'missing',
      {},
      null,
      25,
      0,
      '-releaseDate'
    )
  })

  it('getPatchList uses current tab as patchType', async () => {
    const wrapper = createWrapper()
    wrapper.vm.currentTab = 'installed'
    await wrapper.vm.$nextTick()
    wrapper.vm.getPatchList({}, null, 10, 0)
    expect(searchPatchBasedOnComputerApi).toHaveBeenCalledWith(
      1,
      'installed',
      expect.any(Object),
      null,
      10,
      0,
      '-releaseDate'
    )
  })

  it('switches the list from the pill switcher', async () => {
    const wrapper = createWrapper()
    wrapper.findComponent({ name: 'CustomTabs' }).vm.$emit('update:modelValue', 'installed')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.currentTab).toBe('installed')
  })
})
