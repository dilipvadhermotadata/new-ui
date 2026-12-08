import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isRtl: { value: false },
  }),
}))

const mockGetRemoteOfficesApi = vi.fn().mockResolvedValue({ items: [] })
vi.mock('@modules/patch-management/api/remote-office-api', () => ({
  getRemoteOfficesApi: (...args) => mockGetRemoteOfficesApi(...args),
}))

vi.mock('@components/item-selection-list/remote-office-list.vue', () => ({
  default: {
    name: 'RemoteOfficeSelectionList',
    props: ['selectable', 'scrollable', 'excludedIds'],
    emits: ['selection-change'],
    template: '<div class="remote-office-list" />',
  },
}))

vi.mock('../selected-deployment-targets.vue', () => ({
  default: {
    name: 'SelectedDeploymentTargets',
    props: ['items', 'remoteOffices'],
    emits: ['change', 'remove'],
    template: '<div class="selected-targets" />',
  },
}))

import DeploymentTarget from '../deployment-target.vue'

const mountComp = (props = {}) =>
  mount(DeploymentTarget, {
    props: {
      modelValue: [],
      ...props,
    },
  })

describe('DeploymentTarget', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('isAddDrawerOpen initializes as false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isAddDrawerOpen).toBe(false)
  })

  it('selectedItems initializes from modelValue via watcher', () => {
    const wrapper = mountComp({
      modelValue: [{ remoteOfficeId: 1 }, { remoteOfficeId: 2 }],
    })
    const state = wrapper.vm.$.setupState
    expect(state.selectedItems).toHaveLength(2)
  })

  it('getSelectedOsApplicationItems calls getRemoteOfficesApi when items exist', async () => {
    const wrapper = mountComp({
      modelValue: [{ remoteOfficeId: 5 }],
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(mockGetRemoteOfficesApi).toHaveBeenCalledWith({ ids: [5] })
  })

  it('getSelectedOsApplicationItems skips API when no items', () => {
    mockGetRemoteOfficesApi.mockClear()
    mountComp({ modelValue: [] })
    expect(mockGetRemoteOfficesApi).not.toHaveBeenCalled()
  })

  it('selectionChange maps items to remoteOfficeId objects', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.selectionChange([{ id: 10 }, { id: 20 }])
    expect(state.selectedItems).toEqual([{ remoteOfficeId: 10 }, { remoteOfficeId: 20 }])
  })

  it('handelAddSelectedItems merges items and emits update', () => {
    const wrapper = mountComp({
      modelValue: [{ remoteOfficeId: 1 }],
    })
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ remoteOfficeId: 2 }]
    state.handelAddSelectedItems()
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toHaveLength(2)
  })

  it('handelAddSelectedItems closes drawer', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.isAddDrawerOpen = true
    state.handelAddSelectedItems()
    expect(state.isAddDrawerOpen).toBe(false)
  })

  it('handleDelete filters out item by remoteOfficeId', async () => {
    const wrapper = mountComp({
      modelValue: [{ remoteOfficeId: 1 }, { remoteOfficeId: 2 }],
    })
    const state = wrapper.vm.$.setupState
    await state.handleDelete({ remoteOfficeId: 1 })
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual([{ remoteOfficeId: 2 }])
  })

  it('handleItemChange updates item at correct index', () => {
    const wrapper = mountComp({
      modelValue: [
        { remoteOfficeId: 1, qual: 'a' },
        { remoteOfficeId: 2, qual: 'b' },
      ],
    })
    const state = wrapper.vm.$.setupState
    state.handleItemChange({ remoteOfficeId: 1, qual: 'updated' })
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0][0].qual).toBe('updated')
    expect(emitted[0][0][1].qual).toBe('b')
  })

  it('selectedItems initializes empty when modelValue is empty', () => {
    const wrapper = mountComp({ modelValue: [] })
    const state = wrapper.vm.$.setupState
    expect(state.selectedItems).toHaveLength(0)
  })

  it('selectionChange with empty array clears selectedItems', () => {
    const wrapper = mountComp({ modelValue: [{ remoteOfficeId: 1 }] })
    const state = wrapper.vm.$.setupState
    state.selectionChange([])
    expect(state.selectedItems).toHaveLength(0)
  })

  it('handelAddSelectedItems with empty selectedItems emits only modelValue', () => {
    const wrapper = mountComp({ modelValue: [{ remoteOfficeId: 1 }] })
    const state = wrapper.vm.$.setupState
    state.selectedItems = []
    state.handelAddSelectedItems()
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted[0][0]).toEqual([{ remoteOfficeId: 1 }])
  })

  it('handleItemChange for second item updates only second item', () => {
    const wrapper = mountComp({
      modelValue: [
        { remoteOfficeId: 1, qual: 'a' },
        { remoteOfficeId: 2, qual: 'b' },
      ],
    })
    const state = wrapper.vm.$.setupState
    state.handleItemChange({ remoteOfficeId: 2, qual: 'changed' })
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted[0][0][0].qual).toBe('a')
    expect(emitted[0][0][1].qual).toBe('changed')
  })

  it('handleDelete with nonexistent remoteOfficeId emits unchanged list', async () => {
    const wrapper = mountComp({
      modelValue: [{ remoteOfficeId: 1 }, { remoteOfficeId: 2 }],
    })
    const state = wrapper.vm.$.setupState
    await state.handleDelete({ remoteOfficeId: 99 })
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted[0][0]).toHaveLength(2)
  })
})
