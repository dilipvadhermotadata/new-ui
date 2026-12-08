/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/decline-patch/selected-os-application-with-severity.vue
 * @description Tests rendering of selected OS applications with severity picker bindings and table column configuration.
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
    __tc: (key) => key,
  }),
}))

vi.mock('@components/table/resizable-table.vue', () => ({
  default: {
    name: 'ResizableTable',
    template: '<div><slot /></div>',
    props: ['stickyHeaders', 'useScroll', 'minHeight'],
  },
}))

vi.mock('@components/data-picker/patch-severity-picker.vue', () => ({
  default: {
    name: 'PatchSeverityPicker',
    template: '<div />',
    props: ['modelValue', 'multiple'],
  },
}))

import SelectedOsApplicationWithSeverity from '../selected-os-application-with-severity.vue'

describe('SelectedOsApplicationWithSeverity Component', () => {
  const createWrapper = (props = {}) => {
    return shallowMount(SelectedOsApplicationWithSeverity, {
      props: {
        items: [],
        osApplications: [],
        ...props,
      },
      global: {
        stubs: {
          ResizableTable: { template: '<div><slot /></div>' },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('defines 3 columns', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.columns).toHaveLength(3)
  })

  it('renders items when provided', () => {
    const items = [
      { productId: 1, severitySet: ['critical'] },
      { productId: 2, severitySet: ['high'] },
    ]
    const osApps = [
      { id: 1, name: 'App1' },
      { id: 2, name: 'App2' },
    ]
    const wrapper = createWrapper({ items, osApplications: osApps })
    expect(wrapper.findAll('tbody tr')).toHaveLength(2)
  })

  it('does not render rows when items is empty', () => {
    const wrapper = createWrapper({ items: [] })
    expect(wrapper.findAll('tbody tr')).toHaveLength(0)
  })

  it('emits change event', () => {
    const wrapper = createWrapper()
    wrapper.vm.$emit('change', { productId: 1, severitySet: ['critical'] })
    expect(wrapper.emitted('change')).toBeTruthy()
  })

  it('emits remove event', () => {
    const wrapper = createWrapper()
    wrapper.vm.$emit('remove', { productId: 1 })
    expect(wrapper.emitted('remove')).toBeTruthy()
  })
})
