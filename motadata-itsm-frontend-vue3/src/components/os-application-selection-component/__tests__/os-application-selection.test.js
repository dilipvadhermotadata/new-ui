import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isRtl: { value: false },
  }),
}))

vi.mock('@components/item-selection-list/os-application-list.vue', () => ({
  default: {
    name: 'OsApplicationList',
    props: ['hasActions', 'platformName', 'scrollable', 'deleteFn', 'showNoData', 'manualPatch', 'ids', 'searchable', 'excludedIds', 'selectable'],
    emits: ['selection-change'],
    template: '<div class="os-app-list" />',
  },
}))

import OsApplicationSelectionComponent from '../os-application-selection-component.vue'

const mountComp = (props = {}) =>
  mount(OsApplicationSelectionComponent, {
    props: {
      modelValue: [],
      ...props,
    },
  })

describe('OsApplicationSelectionComponent', () => {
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

  it('handleDrawerHide closes drawer', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.isAddDrawerOpen = true
    state.handleDrawerHide()
    expect(state.isAddDrawerOpen).toBe(false)
  })

  it('handleSelectionChange maps items to ids', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleSelectionChange([{ id: 10 }, { id: 20 }])
    expect(state.selectedItems).toEqual([10, 20])
  })

  it('handleDelete filters out item by id and emits', async () => {
    const wrapper = mountComp({ modelValue: [1, 2, 3] })
    const state = wrapper.vm.$.setupState
    state.selectedItems = [1, 2, 3]
    await state.handleDelete({ id: 2 })
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual([1, 3])
  })

  it('handleAddAction merges modelValue with selectedItems and emits', () => {
    const wrapper = mountComp({ modelValue: [1, 2] })
    const state = wrapper.vm.$.setupState
    state.selectedItems = [3, 4]
    state.handleAddAction()
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual([1, 2, 3, 4])
  })

  it('handleAddAction increments renderCount and hides drawer', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.isAddDrawerOpen = true
    const initial = state.renderCount
    state.handleAddAction()
    expect(state.renderCount).toBe(initial + 1)
    expect(state.isAddDrawerOpen).toBe(false)
  })

  it('refresh increments renderCount', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const initial = state.renderCount
    state.refresh()
    expect(state.renderCount).toBe(initial + 1)
  })

  it('exposes refresh method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.refresh).toBe('function')
  })
})
