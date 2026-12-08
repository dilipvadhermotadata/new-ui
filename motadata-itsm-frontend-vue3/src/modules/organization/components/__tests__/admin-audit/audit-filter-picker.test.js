import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@constants', () => ({
  default: { REQUEST: 'request' },
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: [] },
  }),
}))

import AuditFilterPicker from '../../admin-audit/audit-filter-picker.vue'

const defaultValue = { startDate: '2024-01-01', endDate: '2024-01-31' }

function mount(props = {}) {
  return shallowMount(AuditFilterPicker, {
    props: { modelValue: defaultValue, ...props },
  })
}

describe('AuditFilterPicker component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('auditEventOptions is an array', () => {
    const wrapper = mount()
    expect(Array.isArray(wrapper.vm.auditEventOptions)).toBe(true)
  })

  it('auditEventOptions always contains outgoing_email', () => {
    const wrapper = mount()
    const values = wrapper.vm.auditEventOptions.map((o) => o.value)
    expect(values).toContain('outgoing_email')
  })

  it('auditEventStatusOptions has 7 entries', () => {
    expect(mount().vm.auditEventStatusOptions).toHaveLength(7)
  })

  it('initializes data from modelValue', () => {
    const wrapper = mount({ modelValue: { startDate: '2024-03-01', endDate: '2024-03-31' } })
    expect(wrapper.vm.data.startDate).toBe('2024-03-01')
    expect(wrapper.vm.data.endDate).toBe('2024-03-31')
  })

  it('applyChanges emits update:modelValue, change, and close', () => {
    const wrapper = mount()
    wrapper.vm.applyChanges()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('close')).toBeTruthy()
  })

  it('applyChanges emits a copy of data as update:modelValue', () => {
    const wrapper = mount({ modelValue: { startDate: '2024-05-01', endDate: '2024-05-31' } })
    wrapper.vm.applyChanges()
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    expect(emitted.startDate).toBe('2024-05-01')
    expect(emitted.endDate).toBe('2024-05-31')
  })

  it('updates data when modelValue prop changes', async () => {
    const wrapper = mount()
    await wrapper.setProps({ modelValue: { startDate: '2025-01-01', endDate: '2025-01-31' } })
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.data.startDate).toBe('2025-01-01')
  })
})
