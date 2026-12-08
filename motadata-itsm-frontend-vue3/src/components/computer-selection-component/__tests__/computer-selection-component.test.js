import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

// Mirror vue-i18n strictness: t/tc throw on a non-string key (the real cause of
// "SyntaxError: Invalid arguments" when itemLabel resolves to undefined).
const strictKey = (k) => {
  if (typeof k !== 'string') {
    throw new SyntaxError('Invalid arguments')
  }
  return k
}
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, named) => (named && named.value ? `${strictKey(k)}:${named.value}` : strictKey(k)),
    tc: (k) => strictKey(k),
  }),
}))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isRtl: { value: false },
  }),
}))

vi.mock('@constants', () => ({
  default: { PATCH_COMPUTERS: 'patch_computers' },
}))

import ComputerSelectionComponent from '../computer-selection-component.vue'

describe('ComputerSelectionComponent import filter', () => {
  it('passes importFilterType to the drawer list only', () => {
    const wrapper = mount(ComputerSelectionComponent, {
      props: { modelValue: [], importFilterType: 'endpoint' },
      global: {
        stubs: {
          FlotoDrawer: { template: '<div><slot /></div>' },
          FlotoComputerList: {
            name: 'FlotoComputerList',
            props: { importFilterType: String, searchable: Boolean },
            template: '<div />',
          },
        },
      },
    })
    const lists = wrapper.findAllComponents({ name: 'FlotoComputerList' })
    const drawerList = lists.find((list) => list.props('searchable'))
    const selectedList = lists.find((list) => !list.props('searchable'))
    expect(drawerList.props('importFilterType')).toBe('endpoint')
    expect(selectedList.props('importFilterType')).toBeUndefined()
  })
})

const mountComp = (props = {}) =>
  mount(ComputerSelectionComponent, {
    props: {
      modelValue: [],
      ...props,
    },
  })

describe('ComputerSelectionComponent', () => {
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

  it('hide closes drawer and clears selectedItems', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.isAddDrawerOpen = true
    state.selectedItems = [1, 2]
    state.hide()
    expect(state.isAddDrawerOpen).toBe(false)
    expect(state.selectedItems).toHaveLength(0)
  })

  it('handleDelete removes item by id and emits update', async () => {
    const wrapper = mountComp({ modelValue: [1, 2, 3] })
    const state = wrapper.vm.$.setupState
    await state.handleDelete({ id: 2 })
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual([1, 3])
  })

  it('handleBulkDelete removes multiple ids and emits update', () => {
    const wrapper = mountComp({ modelValue: [1, 2, 3, 4] })
    const state = wrapper.vm.$.setupState
    state.handleBulkDelete([2, 3])
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual([1, 4])
  })

  it('selectionChange maps items to ids', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.selectionChange([{ id: 10 }, { id: 20 }])
    expect(state.selectedItems).toEqual([10, 20])
  })

  it('handleAddSelectedItems merges items and emits update', () => {
    const wrapper = mountComp({ modelValue: [1, 2] })
    const state = wrapper.vm.$.setupState
    state.selectedItems = [3, 4]
    state.handleAddSelectedItems()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual([1, 2, 3, 4])
  })

  it('handleAddSelectedItems closes drawer and increments renderCount', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.isAddDrawerOpen = true
    const initialRenderCount = state.renderCount
    state.handleAddSelectedItems()
    expect(state.isAddDrawerOpen).toBe(false)
    expect(state.renderCount).toBe(initialRenderCount + 1)
  })

  it('exposes refresh method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.refresh).toBe('function')
  })

  it('selectedItems initializes to empty array when modelValue is empty', () => {
    const wrapper = mountComp({ modelValue: [] })
    const state = wrapper.vm.$.setupState
    expect(state.selectedItems).toHaveLength(0)
  })

  it('renderCount initializes to 1', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.renderCount).toBe(1)
  })

  it('handleAddSelectedItems emits union of modelValue and selectedItems', () => {
    const wrapper = mountComp({ modelValue: [1] })
    const state = wrapper.vm.$.setupState
    state.selectedItems = [2, 3]
    state.handleAddSelectedItems()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0]).toEqual([1, 2, 3])
  })

  it('handleAddSelectedItems increments renderCount', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const initial = state.renderCount
    state.handleAddSelectedItems()
    expect(state.renderCount).toBe(initial + 1)
  })

  it('handleDelete returns a Promise', async () => {
    const wrapper = mountComp({ modelValue: [10, 20] })
    const state = wrapper.vm.$.setupState
    const result = state.handleDelete({ id: 10 })
    expect(result).toBeInstanceOf(Promise)
    await result
  })

  it('handleBulkDelete returns a Promise', async () => {
    const wrapper = mountComp({ modelValue: [1, 2, 3] })
    const state = wrapper.vm.$.setupState
    const result = state.handleBulkDelete([2])
    expect(result).toBeInstanceOf(Promise)
    await result
  })

  it('handleBulkDelete with empty array emits full modelValue unchanged', () => {
    const wrapper = mountComp({ modelValue: [1, 2, 3] })
    const state = wrapper.vm.$.setupState
    state.handleBulkDelete([])
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0]).toEqual([1, 2, 3])
  })

  it('selectionChange with empty array sets selectedItems to empty', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.selectedItems = [1, 2]
    state.selectionChange([])
    expect(state.selectedItems).toHaveLength(0)
  })

  it('hide resets selectedItems even when already empty', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.hide()
    expect(state.selectedItems).toHaveLength(0)
    expect(state.isAddDrawerOpen).toBe(false)
  })

  it('handleDelete with id not in modelValue emits full list', async () => {
    const wrapper = mountComp({ modelValue: [1, 2, 3] })
    const state = wrapper.vm.$.setupState
    await state.handleDelete({ id: 99 })
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0]).toEqual([1, 2, 3])
  })

  // ── addLabel: "Add <label>" header (guards against tc(undefined) crash) ──
  describe('addLabel', () => {
    it('uses the default "computer" label when itemLabel is not provided', () => {
      const wrapper = mountComp()
      expect(wrapper.vm.$.setupState.addLabel).toBe('add_value:computer')
    })

    it('uses the provided itemLabel', () => {
      const wrapper = mountComp({ itemLabel: 'agent' })
      expect(wrapper.vm.$.setupState.addLabel).toBe('add_value:agent')
    })

    it('does not crash when itemLabel is an empty string (regression: tc(undefined))', () => {
      // Mounting must not throw even though the strict i18n mock rejects
      // non-string keys — addLabel falls back to "computer".
      expect(() => mountComp({ itemLabel: '' })).not.toThrow()
      const wrapper = mountComp({ itemLabel: '' })
      expect(wrapper.vm.$.setupState.addLabel).toBe('add_value:computer')
    })

    it('renders the add label text in the trigger', () => {
      const wrapper = mountComp({ itemLabel: 'agent' })
      expect(wrapper.text()).toContain('add_value:agent')
    })
  })
})
