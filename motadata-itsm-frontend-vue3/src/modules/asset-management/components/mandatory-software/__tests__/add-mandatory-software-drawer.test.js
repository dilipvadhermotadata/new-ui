import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/constants', () => ({
  default: {
    ASSET_SOFTWARE: 'asset_software',
    ASSET_HARDWARE: 'asset_hardware',
  },
}))

vi.mock('@/modules/asset/asset-api', () => ({
  searchAssetsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  bulkUpdateApi: vi.fn(() => Promise.resolve({ failed: [] })),
}))

vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeRestFromModule: { asset_software: 'software', asset_hardware: 'hardware' },
}))

vi.mock('@data/search', () => ({
  transformSearchCriteriaForServer: vi.fn((mod, q) => q),
  transformSearchCriteriasForServer: vi.fn(() => ({ quals: [] })),
}))

vi.mock('@motadata/ui', () => ({
  errorToast: vi.fn(),
}))

vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: { name: 'AssetSelectionList', template: '<div/>' },
}))

import AddMandatorySoftwareDrawer from '../add-mandatory-software-drawer.vue'
import { bulkUpdateApi, searchAssetsApi } from '@/modules/asset/asset-api'

describe('AddMandatorySoftwareDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = () =>
    shallowMount(AddMandatorySoftwareDrawer, {
      global: { plugins: [createPinia()] },
    })

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('isDrawerOpen is initially false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
  })

  it('selectedItems is initially empty array', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.selectedItems).toEqual([])
  })

  it('triggerDrawer sets isDrawerOpen to true after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.triggerDrawer()
    vi.advanceTimersByTime(300)
    expect(state.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('handleHide sets isDrawerOpen to false and clears selectedItems', async () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    state.selectedItems = [{ id: 1 }]
    state.handleHide()
    vi.advanceTimersByTime(500)
    expect(state.isDrawerOpen).toBe(false)
    expect(state.selectedItems).toEqual([])
    vi.useRealTimers()
  })

  it('selectionChange updates selectedItems', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.selectionChange([{ id: 10 }, { id: 11 }])
    expect(state.selectedItems).toEqual([{ id: 10 }, { id: 11 }])
  })

  it('updateTicketFn calls bulkUpdateApi with selected item ids', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ id: 5 }, { id: 6 }]
    await state.updateTicketFn()
    expect(bulkUpdateApi).toHaveBeenCalledWith(
      'asset_software',
      [5, 6],
      expect.objectContaining({ isMandatory: true }),
      'mandatory_software',
      'add'
    )
  })

  it('updateTicketFn emits done on success', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ id: 1 }]
    await state.updateTicketFn()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('updateTicketFn sets isDrawerOpen to false after completion', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ id: 1 }]
    state.isDrawerOpen = true
    await state.updateTicketFn()
    expect(state.isDrawerOpen).toBe(false)
  })

  it('fetchNonMandatorySoftwareAssets calls searchAssetsApi', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const criterias = { quals: [] }
    await state.fetchNonMandatorySoftwareAssets(null, criterias, 10, 0)
    expect(searchAssetsApi).toHaveBeenCalled()
  })
})
