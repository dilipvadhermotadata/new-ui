import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/components/table/resizable-table.vue', () => ({
  default: { name: 'ResizableTable', template: '<div><slot/></div>' },
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<span/>' },
}))

import BulkUpdateErrorDrawer from '../bulk-update-error-drawer.vue'

describe('BulkUpdateErrorDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const defaultErrors = [
    { id: 1, name: 'ASSET-001', subject: 'Asset One', message: 'Cannot update' },
    { id: 2, name: 'ASSET-002', subject: 'Asset Two', message: 'Invalid status' },
  ]

  const mountComponent = (props = {}) =>
    shallowMount(BulkUpdateErrorDrawer, {
      props: {
        errors: defaultErrors,
        moduleName: 'asset_hardware',
        ...props,
      },
      global: { plugins: [createPinia()] },
    })

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts errors prop', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('errors')).toEqual(defaultErrors)
  })

  it('accepts moduleName prop', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('moduleName')).toBe('asset_hardware')
  })

  it('isOpen is initially false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.isOpen).toBe(false)
  })

  it('accepts empty errors array', () => {
    const wrapper = mountComponent({ errors: [] })
    expect(wrapper.props('errors')).toEqual([])
  })

  it('accepts custom moduleName', () => {
    const wrapper = mountComponent({ moduleName: 'asset_software' })
    expect(wrapper.props('moduleName')).toBe('asset_software')
  })

  it('isOpen can be set to true', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.isOpen = true
    expect(state.isOpen).toBe(true)
  })
})
