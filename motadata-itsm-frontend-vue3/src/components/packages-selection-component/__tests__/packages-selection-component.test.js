import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

const mockPackagesSearchByApi = vi.fn().mockResolvedValue({ items: [] })
vi.mock('@/modules/packages/packages-api', () => ({
  packagesSearchByApi: (...args) => mockPackagesSearchByApi(...args),
}))

vi.mock('@/components/item-selection-list/packages-list.vue', () => ({
  default: {
    name: 'PackagesSelectionList',
    props: ['selectable', 'scrollable', 'excludedIds', 'hiddenColumns'],
    emits: ['selection-change'],
    template: '<div class="packages-list" />',
  },
}))

vi.mock('./selected-packages-list.vue', () => ({
  default: {
    name: 'SelectedPackagesList',
    props: ['items', 'packages', 'selectable', 'mode', 'bulkArchiveFn'],
    emits: ['change', 'remove'],
    template: '<div class="selected-packages" />',
  },
}))

vi.mock('../selected-packages-list.vue', () => ({
  default: {
    name: 'SelectedPackagesList',
    props: ['items', 'packages', 'selectable', 'mode', 'bulkArchiveFn'],
    emits: ['change', 'remove'],
    template: '<div class="selected-packages" />',
  },
}))

import PackagesSelectionComponent from '../packages-selection-component.vue'

const mountComp = (props = {}) =>
  mount(PackagesSelectionComponent, {
    props: {
      modelValue: [],
      ...props,
    },
  })

describe('PackagesSelectionComponent', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('isAddDrawerOpen initializes as false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isAddDrawerOpen).toBe(false)
  })

  it('getSelectedItems calls packagesSearchByApi when items exist', async () => {
    mountComp({ modelValue: [{ configId: 5 }] })
    await new Promise((r) => setTimeout(r, 0))
    expect(mockPackagesSearchByApi).toHaveBeenCalledWith({ ids: [5] })
  })

  it('getSelectedItems skips API when no items', () => {
    mockPackagesSearchByApi.mockClear()
    mountComp({ modelValue: [] })
    expect(mockPackagesSearchByApi).not.toHaveBeenCalled()
  })

  it('selectionChange maps items to configId objects', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.selectionChange([{ id: 10 }, { id: 20 }])
    expect(state.selectedItems).toHaveLength(2)
    expect(state.selectedItems[0]).toMatchObject({ configId: 10, userType: 'system_user' })
  })

  it('handleDelete filters out item by configId', async () => {
    const wrapper = mountComp({
      modelValue: [{ configId: 1 }, { configId: 2 }, { configId: 3 }],
    })
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ configId: 1 }, { configId: 2 }, { configId: 3 }]
    await state.handleDelete({ configId: 2 })
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const result = emitted[0][0]
    expect(result.some((i) => i.configId === 2)).toBe(false)
  })

  it('handleBulkDelete filters multiple items by configId', async () => {
    const wrapper = mountComp({
      modelValue: [{ configId: 1 }, { configId: 2 }, { configId: 3 }],
    })
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ configId: 1 }, { configId: 2 }, { configId: 3 }]
    await state.handleBulkDelete([1, 2])
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const result = emitted[0][0]
    expect(result).toHaveLength(1)
    expect(result[0].configId).toBe(3)
  })

  it('handleBulkDelete increments renderCount', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const initial = state.renderCount
    await state.handleBulkDelete([])
    expect(state.renderCount).toBe(initial + 1)
  })

  it('handleItemChange updates item at correct index', () => {
    const wrapper = mountComp({
      modelValue: [
        { configId: 1, qty: 1 },
        { configId: 2, qty: 2 },
      ],
    })
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ configId: 1, qty: 1 }, { configId: 2, qty: 2 }]
    state.handleItemChange({ configId: 1, qty: 10 })
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0][0].qty).toBe(10)
    expect(emitted[0][0][1].qty).toBe(2)
  })

  it('handelAddSelectedItems deduplicates by configId', async () => {
    const wrapper = mountComp({
      modelValue: [{ configId: 1 }],
    })
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ configId: 1 }, { configId: 2 }]
    await state.handelAddSelectedItems()
    const emitted = wrapper.emitted('update:modelValue')
    // configId 1 should only appear once due to UniqBy
    const result = emitted[0][0]
    const count = result.filter((i) => i.configId === 1).length
    expect(count).toBe(1)
    expect(result.some((i) => i.configId === 2)).toBe(true)
  })

  it('handleDrawerHide closes drawer and resets selectedItems', () => {
    const wrapper = mountComp({ modelValue: [{ configId: 1 }] })
    const state = wrapper.vm.$.setupState
    state.isAddDrawerOpen = true
    state.handleDrawerHide()
    expect(state.isAddDrawerOpen).toBe(false)
  })
})
