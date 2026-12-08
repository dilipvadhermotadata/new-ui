import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@components/item-selection-list/patch-list.vue', () => ({
  default: {
    name: 'PatchSelectionList',
    props: [
      'scrollable',
      'ids',
      'hasActions',
      'showNoData',
      'deleteFn',
      'selectable',
      'allowBulkAction',
      'mode',
      'bulkArchiveFn',
      'searchable',
      'patchActionType',
      'excludedIds',
      'importFilterType',
    ],
    emits: ['selection-change'],
    expose: ['refresh'],
    setup(props, { expose }) {
      expose({ refresh: vi.fn() })
      return {}
    },
    template: '<div class="patch-list" />',
  },
}))

import PatchSelectionComponent from '../patch-selection-component.vue'

const mountComp = (props = {}) =>
  mount(PatchSelectionComponent, {
    props: {
      modelValue: [],
      ...props,
    },
  })

describe('PatchSelectionComponent', () => {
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
    const wrapper = mountComp({ modelValue: [1, 2, 3] })
    const state = wrapper.vm.$.setupState
    expect(state.selectedItems).toEqual([1, 2, 3])
  })

  it('selectionChange maps items to ids', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.selectionChange([{ id: 5 }, { id: 10 }])
    expect(state.selectedItems).toEqual([5, 10])
  })

  it('handleDelete filters item by id and emits', async () => {
    const wrapper = mountComp({ modelValue: [1, 2, 3] })
    const state = wrapper.vm.$.setupState
    await state.handleDelete({ id: 2 })
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual([1, 3])
  })

  it('handleBulkDelete filters multiple ids and emits', async () => {
    const wrapper = mountComp({ modelValue: [1, 2, 3, 4] })
    const state = wrapper.vm.$.setupState
    await state.handleBulkDelete([2, 3])
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual([1, 4])
  })

  it('handelAddSelectedItems merges items and emits', () => {
    const wrapper = mountComp({ modelValue: [1, 2] })
    const state = wrapper.vm.$.setupState
    state.selectedItems = [3, 4]
    state.handelAddSelectedItems()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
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

  it('passes importFilterType to the drawer list only', () => {
    const wrapper = mountComp({ importFilterType: 'patch' })
    const [selectedList, drawerList] = wrapper.findAllComponents({ name: 'PatchSelectionList' })
    expect(selectedList.props('importFilterType')).toBeUndefined()
    expect(drawerList.props('importFilterType')).toBe('patch')
  })
})
