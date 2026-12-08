import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@components/item-selection-list/registry-list.vue', () => ({
  default: {
    name: 'RegistrySelectionList',
    props: ['scrollable', 'ids', 'hasActions', 'showNoData', 'deleteFn', 'allowBulkAction', 'selectable', 'mode', 'bulkArchiveFn', 'searchable', 'excludedIds'],
    emits: ['selection-change'],
    expose: ['refresh'],
    setup(props, { expose }) { expose({ refresh: vi.fn() }); return {} },
    template: '<div class="registry-list" />',
  },
}))

import RegistrySelectionComponent from '../registry-selection-component.vue'

const mountComp = (props = {}) =>
  mount(RegistrySelectionComponent, {
    props: {
      modelValue: [],
      ...props,
    },
  })

describe('RegistrySelectionComponent', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('isAddDrawerOpen initializes as false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isAddDrawerOpen).toBe(false)
  })

  it('selectedItems initializes from modelValue watcher', () => {
    const wrapper = mountComp({ modelValue: [1, 2] })
    const state = wrapper.vm.$.setupState
    expect(state.selectedItems).toEqual([1, 2])
  })

  it('selectionChange maps items to ids', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.selectionChange([{ id: 7 }, { id: 8 }])
    expect(state.selectedItems).toEqual([7, 8])
  })

  it('handleDelete filters item by id and emits', async () => {
    const wrapper = mountComp({ modelValue: [1, 2, 3] })
    const state = wrapper.vm.$.setupState
    state.selectedItems = [1, 2, 3]
    await state.handleDelete({ id: 2 })
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual([1, 3])
  })

  it('handleBulkDelete filters multiple ids and emits', async () => {
    const wrapper = mountComp({ modelValue: [1, 2, 3, 4] })
    const state = wrapper.vm.$.setupState
    state.selectedItems = [1, 2, 3, 4]
    await state.handleBulkDelete([1, 3])
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual([2, 4])
  })

  it('handleBulkDelete does not increment renderCount', async () => {
    const wrapper = mountComp({ modelValue: [] })
    const state = wrapper.vm.$.setupState
    const initial = state.renderCount
    await state.handleBulkDelete([])
    expect(state.renderCount).toBe(initial)
  })

  it('handelAddSelectedItems merges modelValue with selectedItems', () => {
    const wrapper = mountComp({ modelValue: [1, 2] })
    const state = wrapper.vm.$.setupState
    state.selectedItems = [3, 4]
    state.handelAddSelectedItems()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0]).toEqual([1, 2, 3, 4])
  })

  it('handelAddSelectedItems closes drawer and increments renderCount', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.isAddDrawerOpen = true
    const initial = state.renderCount
    state.handelAddSelectedItems()
    expect(state.isAddDrawerOpen).toBe(false)
    expect(state.renderCount).toBe(initial + 1)
  })

  it('exposes refresh method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.refresh).toBe('function')
  })
})
