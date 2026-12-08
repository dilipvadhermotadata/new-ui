/**
 * Test type: Component
 * Covers: components/allocated-asset-tab.vue — selection, allocate, deallocate, detail-tab download
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: {
    name: 'AssetSelectionList',
    props: ['disabled', 'hasActions'],
    template:
      '<div class="asl"><slot name="search-selector" /><slot name="no-data" /><slot name="action" :item="{ id: 10 }" :stick-action="() => {}" :unstick-action="() => {}" /></div>',
    methods: { refresh() {} },
  },
}))

vi.mock('../../software-license-api', () => ({
  getAgentBasedAssetsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@/modules/asset/asset-api', () => ({
  searchAssetsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@/data/search', () => ({
  transformSearchCriteriaForServer: vi.fn((m, q) => ({ ...q, _server: true })),
}))

vi.mock('@/components/export/detail-tab-download-button.vue', () => ({
  default: {
    name: 'DetailTabDownloadButton',
    props: ['parentModel', 'detailTab', 'resource', 'tabLabel'],
    template: '<div />',
  },
}))

import AllocatedAssetTab from '../allocated-asset-tab.vue'
import { getAgentBasedAssetsApi } from '../../software-license-api'
import { searchAssetsApi } from '@/modules/asset/asset-api'

describe('AllocatedAssetTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  function createWrapper(props = {}) {
    return shallowMount(AllocatedAssetTab, {
      props: {
        resource: { id: 1, allocatedAssetIds: [10, 20] },
        updateApi: vi.fn().mockResolvedValue({}),
        resourceId: 1,
        ...props,
      },
    })
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('isAddDrawerOpen defaults to false', () => {
    expect(createWrapper().vm.isAddDrawerOpen).toBe(false)
  })

  it('selectionChange updates selectedItems', () => {
    const wrapper = createWrapper()
    wrapper.vm.selectionChange([{ id: 5 }, { id: 6 }])
    expect(wrapper.vm.selectedItems).toEqual([{ id: 5 }, { id: 6 }])
  })

  it('handleDeallocate calls updateApi with id removed', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = createWrapper({ updateApi })
    wrapper.vm.list = { refresh: vi.fn() }
    wrapper.vm.handleDeallocate({ id: 10 })
    expect(updateApi).toHaveBeenCalledWith({ allocatedAssetIds: [20] })
    await new Promise((r) => setTimeout(r, 0))
  })

  it('handleAddAction calls updateApi with merged ids', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = createWrapper({ updateApi })
    // list ref is not populated in shallowMount; provide a stub so the .refresh() chain doesn't throw
    wrapper.vm.list = { refresh: vi.fn() }
    wrapper.vm.selectedItems = [{ id: 30 }, { id: 40 }]
    await wrapper.vm.handleAddAction()
    expect(updateApi).toHaveBeenCalledWith({
      allocatedAssetIds: [10, 20, 30, 40],
    })
  })

  it('handleAddAction returns early when already processing', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = createWrapper({ updateApi })
    wrapper.vm.processing = true
    await wrapper.vm.handleAddAction()
    expect(updateApi).not.toHaveBeenCalled()
  })

  it('getAgentBasedAssets calls api with resourceId and selected search', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.getAgentBasedAssets('asset_hardware', { quals: [] }, 10, 0)
    expect(getAgentBasedAssetsApi).toHaveBeenCalledWith(1, { quals: [] }, 10, 0, {
      isGetAllAssets: true,
    })
  })

  it('fetchAllocatedAssetFn adds the allocated-ids qualification', async () => {
    const wrapper = createWrapper()
    const criterias = { quals: [] }
    await wrapper.vm.fetchAllocatedAssetFn('asset_hardware', criterias, 10, 0)
    // The list hands over a clone, so pushing into it is safe.
    const sent = searchAssetsApi.mock.calls[0][1]
    expect(sent.quals).toHaveLength(1)
    expect(sent.quals[0].paramName).toBe('id')
  })

  // The prototype puts the card/list switch in the title row, so the tab owns
  // the mode and hands it to the list instead of using the list's own toggle.
  it('drives the allocated list card view from its title-row toggle', async () => {
    const wrapper = createWrapper()
    const list = () => wrapper.findComponent({ name: 'AssetSelectionList' })
    expect(list().attributes()).toHaveProperty('card-view')
    expect(list().attributes('view-mode')).toBe('list')
    const toggle = wrapper.findComponent({ name: 'ViewModeToggle' })
    expect(toggle.exists()).toBe(true)
    toggle.vm.$emit('update:modelValue', 'card')
    await wrapper.vm.$nextTick()
    expect(list().attributes('view-mode')).toBe('card')
  })
  describe('detail-tab download button', () => {
    const downloadBtn = (wrapper) => wrapper.findComponent({ name: 'DetailTabDownloadButton' })

    const resolveFetch = async (wrapper, items, criterias = { quals: [] }) => {
      searchAssetsApi.mockResolvedValue({ items, total: items.length })
      const result = await wrapper.vm.fetchAllocatedAssetFn('asset_hardware', criterias, 10, 0)
      await wrapper.vm.$nextTick()
      return result
    }

    it('is hidden until the first fetch resolves rows', () => {
      expect(downloadBtn(createWrapper()).exists()).toBe(false)
    })

    it('is shown with the asset-allocation tab key once rows exist', async () => {
      const wrapper = createWrapper({
        resource: { id: 1, displayName: 'LIC-1', allocatedAssetIds: [10] },
      })
      await resolveFetch(wrapper, [{ id: 10 }])
      const btn = downloadBtn(wrapper)
      expect(btn.exists()).toBe(true)
      expect(btn.props('parentModel')).toBe('software_license')
      expect(btn.props('detailTab')).toBe('license_asset_allocation')
      expect(btn.props('tabLabel')).toBe('allocation')
      expect(btn.props('resource')).toEqual({
        id: 1,
        displayName: 'LIC-1',
        allocatedAssetIds: [10],
      })
    })

    it('stays hidden when the tab is empty', async () => {
      const wrapper = createWrapper()
      await resolveFetch(wrapper, [])
      expect(downloadBtn(wrapper).exists()).toBe(false)
    })

    it('stays visible when an in-tab search matches nothing', async () => {
      const wrapper = createWrapper()
      await resolveFetch(wrapper, [{ id: 10 }])
      expect(downloadBtn(wrapper).exists()).toBe(true)
      // a filtered fetch with no matches must not hide the button
      await resolveFetch(wrapper, [], { quals: [{ paramName: 'name' }] })
      expect(downloadBtn(wrapper).exists()).toBe(true)
    })

    it('returns the list payload unchanged', async () => {
      const wrapper = createWrapper()
      const result = await resolveFetch(wrapper, [{ id: 12 }])
      expect(result).toEqual({ items: [{ id: 12 }], total: 1 })
    })
  })

  describe('full render', () => {
    const slotStubs = {
      FlotoDrawer: {
        name: 'FlotoDrawer',
        template:
          '<div class="drawer"><slot name="title" /><slot /><slot name="actions" :hide="() => $emit(\'hide\')" /></div>',
      },
      FlotoScrollDropdown: {
        name: 'FlotoScrollDropdown',
        props: ['options', 'modelValue'],
        template:
          '<div class="sd"><slot name="trigger" :toggle="() => {}" /><slot name="menu-item" :item="options[1]" :select-item="(i) => $emit(\'update:modelValue\', i.key)" /></div>',
      },
      FlotoDeleteBtn: {
        name: 'FlotoDeleteBtn',
        template: '<div class="del"><slot /></div>',
      },
      MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
    }
    const mountFull = (props = {}) =>
      mount(AllocatedAssetTab, {
        props: {
          resource: { id: 1, allocatedAssetIds: [10, 20] },
          updateApi: vi.fn().mockResolvedValue({}),
          resourceId: 1,
          ...props,
        },
        global: { stubs: slotStubs },
      })

    it('renders the allocate button, empty state and per-row deallocate action', () => {
      const wrapper = mountFull()
      expect(wrapper.text()).toContain('allocate')
      expect(wrapper.findComponent({ name: 'DetailEmptyState' }).exists()).toBe(true)
      expect(wrapper.findAllComponents({ name: 'FlotoDeleteBtn' })).toHaveLength(1)
    })

    it('omits the deallocate action when disabled', () => {
      expect(mountFull({ disabled: true }).findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(
        false
      )
    })

    it('deallocates the row through the confirm event', async () => {
      const updateApi = vi.fn().mockResolvedValue({})
      const wrapper = mountFull({ updateApi })
      wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      await flushPromises()
      expect(updateApi).toHaveBeenCalledWith({ allocatedAssetIds: [20] })
    })

    it('opens the drawer from the allocate button and via the exposed method', async () => {
      const wrapper = mountFull()
      const allocate = wrapper.findAllComponents({ name: 'MButton' })[0]
      await allocate.trigger('click')
      expect(wrapper.vm.isAddDrawerOpen).toBe(true)
      wrapper.vm.isAddDrawerOpen = false
      wrapper.vm.openAllocate()
      expect(wrapper.vm.isAddDrawerOpen).toBe(true)
    })

    it('enables Add only with a selection and submits it', async () => {
      const updateApi = vi.fn().mockResolvedValue({})
      const wrapper = mountFull({ updateApi })
      const lists = wrapper.findAllComponents({ name: 'AssetSelectionList' })
      lists[1].vm.$emit('selection-change', [{ id: 99 }])
      await flushPromises()
      expect(wrapper.vm.selectedItems).toEqual([{ id: 99 }])
      await wrapper.vm.handleAddAction()
      expect(updateApi).toHaveBeenCalledWith({ allocatedAssetIds: [10, 20, 99] })
    })

    it('switches the search selector and refreshes the asset list', async () => {
      const wrapper = mountFull()
      const dd = wrapper.findComponent({ name: 'FlotoScrollDropdown' })
      expect(wrapper.vm.selectedSearch).toBe('all_assets')
      wrapper.find('.sd a').element.click()
      await flushPromises()
      expect(wrapper.vm.selectedSearch).toBe('assets_with_software_installed')
      expect(dd.exists()).toBe(true)
    })

    it('closes the drawer and resets the search after hide', async () => {
      vi.useFakeTimers()
      const wrapper = mountFull()
      wrapper.vm.isAddDrawerOpen = true
      wrapper.vm.selectedSearch = 'assets_with_software_installed'
      wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
      vi.advanceTimersByTime(500)
      vi.useRealTimers()
      expect(wrapper.vm.isAddDrawerOpen).toBe(false)
      expect(wrapper.vm.selectedSearch).toBe('all_assets')
    })

    it('passes isGetAllAssets false for the installed-software filter', async () => {
      const wrapper = mountFull()
      wrapper.vm.selectedSearch = 'assets_with_software_installed'
      await wrapper.vm.getAgentBasedAssets('m', { quals: [] }, 5, 0)
      expect(getAgentBasedAssetsApi).toHaveBeenCalledWith(1, { quals: [] }, 5, 0, {
        isGetAllAssets: false,
      })
    })
  })
})
