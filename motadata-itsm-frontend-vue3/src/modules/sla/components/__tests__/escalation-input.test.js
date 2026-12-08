import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@components/action/action-list.vue', () => ({
  default: { template: '<div />', name: 'ActionList' },
}))
vi.mock('../helpers/utils', () => ({
  getValidationRulesForEscalationTime: vi.fn((unit) => {
    if (unit === 'minutes') return { min_value: 5, max_value: 43200 }
    if (unit === 'hours') return { min_value: 1, max_value: 720 }
    if (unit === 'days') return { min_value: 1, max_value: 30 }
    if (unit === 'percentage') return { min_value: 1, max_value: 100 }
    return {}
  }),
}))

import { shallowMount } from '@vue/test-utils'
import EscalationInput from '../escalation-input.vue'

function mount(props = {}) {
  return shallowMount(EscalationInput, {
    props: {
      value: { durationType: 'before', time: 30, timeUnit: 'minutes', actions: [] },
      order: 1,
      actionOptions: [],
      moduleName: 'request',
      ...props,
    },
    global: {
      provide: {
        popupContext: {
          hide: vi.fn(),
          show: vi.fn(),
        },
      },
    },
  })
}

describe('EscalationInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without error', () => {
    expect(mount().exists()).toBe(true)
  })

  it('shows escalation order in template', () => {
    const wrapper = mount({ order: 2 })
    expect(wrapper.text()).toContain('2')
  })

  it('validationRules includes required and nonzero', () => {
    const wrapper = mount({ value: { timeUnit: 'minutes', actions: [] } })
    expect(wrapper.vm.validationRules.required).toBe(true)
    expect(wrapper.vm.validationRules.nonzero).toBe(true)
  })

  it('validationRules includes min_value for minutes unit', () => {
    const wrapper = mount({ value: { timeUnit: 'minutes', actions: [] } })
    expect(wrapper.vm.validationRules.min_value).toBe(5)
    expect(wrapper.vm.validationRules.max_value).toBe(43200)
  })

  it('validationRules includes correct values for hours unit', () => {
    const wrapper = mount({ value: { timeUnit: 'hours', actions: [] } })
    expect(wrapper.vm.validationRules.min_value).toBe(1)
    expect(wrapper.vm.validationRules.max_value).toBe(720)
  })

  it('validationRules includes correct values for percentage unit', () => {
    const wrapper = mount({ value: { timeUnit: 'percentage', actions: [] } })
    expect(wrapper.vm.validationRules.min_value).toBe(1)
    expect(wrapper.vm.validationRules.max_value).toBe(100)
  })

  it('durationTypeOptions contains before and after entries', () => {
    const wrapper = mount()
    expect(wrapper.vm.durationTypeOptions).toEqual([
      { text: 'slaModule.before', value: 'before' },
      { text: 'slaModule.after', value: 'after' },
    ])
  })

  it('emits remove when remove button is clicked', async () => {
    const wrapper = mount()
    await wrapper.find('[aria-label="remove"]').trigger('click')
    expect(wrapper.emitted('remove')).toBeTruthy()
  })
})
