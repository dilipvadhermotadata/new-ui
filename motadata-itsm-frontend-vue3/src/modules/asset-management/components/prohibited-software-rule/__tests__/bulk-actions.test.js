import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../../api/prohibited-rules-api', () => ({
  bulkDeleteApi: vi.fn(() => Promise.resolve()),
  bulkEnableOrDisableApi: vi.fn(() => Promise.resolve()),
}))

vi.mock('@/components/bulk-action-menu.vue', () => ({
  default: {
    name: 'BulkActionMenu',
    template:
      '<div><slot name="enable" :hide="() => {}" /><slot name="disable" :hide="() => {}" /><slot name="delete" :hide="() => {}" /></div>',
  },
}))

vi.mock('./action-menu-items/enable.vue', () => ({
  default: { name: 'Enable', template: '<div/>' },
}))

vi.mock('./action-menu-items/disable.vue', () => ({
  default: { name: 'Disable', template: '<div/>' },
}))

vi.mock('./action-menu-items/delete.vue', () => ({
  default: { name: 'Delete', template: '<div/>' },
}))

import BulkActions from '../bulk-actions.vue'
import { bulkDeleteApi, bulkEnableOrDisableApi } from '../../../api/prohibited-rules-api'

describe('BulkActions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const defaultProps = {
    moduleName: 'software_rules',
    selectedItemIds: [1, 2, 3],
    items: [{ id: 1 }, { id: 2 }, { id: 3 }],
    toggleSelectAll: vi.fn(),
    refreshList: vi.fn(() => Promise.resolve()),
  }

  const mountComponent = (props = {}) =>
    shallowMount(BulkActions, {
      props: { ...defaultProps, ...props },
      global: { plugins: [createPinia()] },
    })

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts moduleName prop', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('moduleName')).toBe('software_rules')
  })

  it('accepts selectedItemIds prop', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('selectedItemIds')).toEqual([1, 2, 3])
  })

  it('actions computed returns delete, enable, disable', () => {
    const wrapper = mountComponent()
    // computed auto-unwrapped
    expect(wrapper.vm.$.setupState.actions).toEqual(['delete', 'enable', 'disable'])
  })

  it('bulkDelete calls bulkDeleteApi with selectedItemIds', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.$.setupState.bulkDelete()
    expect(bulkDeleteApi).toHaveBeenCalledWith([1, 2, 3])
  })

  it('bulkDelete calls refreshList after delete', async () => {
    const refreshList = vi.fn(() => Promise.resolve())
    const wrapper = mountComponent({ refreshList })
    await wrapper.vm.$.setupState.bulkDelete()
    expect(refreshList).toHaveBeenCalled()
  })

  it('bulkEnable calls bulkEnableOrDisableApi with false (enable)', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.$.setupState.bulkEnable()
    expect(bulkEnableOrDisableApi).toHaveBeenCalledWith([1, 2, 3], false)
  })

  it('bulkEnable calls refreshList after enable', async () => {
    const refreshList = vi.fn(() => Promise.resolve())
    const wrapper = mountComponent({ refreshList })
    await wrapper.vm.$.setupState.bulkEnable()
    expect(refreshList).toHaveBeenCalled()
  })

  it('bulkDisable calls bulkEnableOrDisableApi with true (disable)', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.$.setupState.bulkDisable()
    expect(bulkEnableOrDisableApi).toHaveBeenCalledWith([1, 2, 3], true)
  })

  it('bulkDisable calls refreshList after disable', async () => {
    const refreshList = vi.fn(() => Promise.resolve())
    const wrapper = mountComponent({ refreshList })
    await wrapper.vm.$.setupState.bulkDisable()
    expect(refreshList).toHaveBeenCalled()
  })
})
