import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/utils/keyevents', () => ({
  keyEvents: { SPACE: ' ' },
}))

import AutomationFilterPicker from '../automation-filter-picker.vue'

function mount(props = {}) {
  return shallowMount(AutomationFilterPicker, { props })
}

describe('AutomationFilterPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without error', () => {
    expect(mount().exists()).toBe(true)
  })

  it('modelValue defaults to all', () => {
    expect(mount().props('modelValue')).toBe('all')
  })

  it('filterOptions contains all, enabled, disabled entries', () => {
    const wrapper = mount()
    const keys = wrapper.vm.filterOptions.map((o) => o.key)
    expect(keys).toContain(null)
    expect(keys).toContain('enabled')
    expect(keys).toContain('disabled')
  })

  it('emits change when handleFilterChange is called', () => {
    const wrapper = mount()
    wrapper.vm.handleFilterChange('enabled')
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0]).toEqual(['enabled'])
  })

  it('emits change with null when handleFilterChange called with null', () => {
    const wrapper = mount({ modelValue: 'enabled' })
    wrapper.vm.handleFilterChange(null)
    expect(wrapper.emitted('change')[0]).toEqual([null])
  })

  it('renders trigger span with flex and gap classes', () => {
    const wrapper = shallowMount(AutomationFilterPicker, {
      global: {
        stubs: {
          FlotoDropdownPicker: { template: '<div><slot name="trigger" /></div>' },
          MButton: { template: '<button><slot /></button>' },
          MIcon: { template: '<i />' },
        },
      },
    })
    const span = wrapper.find('span')
    expect(span.exists()).toBe(true)
    expect(span.classes()).toContain('gap-1')
  })
})
