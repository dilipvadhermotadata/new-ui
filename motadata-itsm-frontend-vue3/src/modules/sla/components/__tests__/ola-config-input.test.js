import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'ola-guid-001'),
}))
vi.mock('../helpers/utils', () => ({
  getValidationRulesForEscalationTime: vi.fn((unit) => {
    if (unit === 'minutes') return { min_value: 5, max_value: 43200 }
    if (unit === 'hours') return { min_value: 1, max_value: 720 }
    if (unit === 'days') return { min_value: 1, max_value: 30 }
    return {}
  }),
}))

import { shallowMount } from '@vue/test-utils'
import OlaConfigInput from '../ola-config-input.vue'

function mount(props = {}) {
  return shallowMount(OlaConfigInput, {
    props: {
      value: { time: 60, timeUnit: 'minutes', groupIds: [] },
      order: 1,
      moduleName: 'request',
      ...props,
    },
  })
}

describe('OlaConfigInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without error', () => {
    expect(mount().exists()).toBe(true)
  })

  it('shows order number in template', () => {
    const wrapper = mount({ order: 3 })
    expect(wrapper.text()).toContain('3')
  })

  it('validationRules includes required and nonzero', () => {
    const wrapper = mount({ value: { timeUnit: 'hours', groupIds: [] } })
    expect(wrapper.vm.validationRules.required).toBe(true)
    expect(wrapper.vm.validationRules.nonzero).toBe(true)
  })

  it('validationRules includes min/max for minutes unit', () => {
    const wrapper = mount({ value: { timeUnit: 'minutes', groupIds: [] } })
    expect(wrapper.vm.validationRules.min_value).toBe(5)
    expect(wrapper.vm.validationRules.max_value).toBe(43200)
  })

  it('validationRules includes min/max for hours unit', () => {
    const wrapper = mount({ value: { timeUnit: 'hours', groupIds: [] } })
    expect(wrapper.vm.validationRules.min_value).toBe(1)
    expect(wrapper.vm.validationRules.max_value).toBe(720)
  })

  it('validationRules includes min/max for days unit', () => {
    const wrapper = mount({ value: { timeUnit: 'days', groupIds: [] } })
    expect(wrapper.vm.validationRules.min_value).toBe(1)
    expect(wrapper.vm.validationRules.max_value).toBe(30)
  })

  it('emits remove when remove link is clicked', async () => {
    const wrapper = mount()
    await wrapper.find('[aria-label="remove"]').trigger('click')
    expect(wrapper.emitted('remove')).toBeTruthy()
  })
})
