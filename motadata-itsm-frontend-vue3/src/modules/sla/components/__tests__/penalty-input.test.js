import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@components/data-picker/currency-picker.vue', () => ({
  default: { template: '<div />', name: 'CurrencyPicker' },
}))

import { shallowMount } from '@vue/test-utils'
import PenaltyInput from '../penalty-input.vue'

const defaultValue = {
  guid: 'p-guid-1',
  penaltyType: 'cumulative',
  fromUnit: 'hours',
  toUnit: 'hours',
  penaltyPerUnit: 'hours',
  durationFrom: 1,
  durationTo: 5,
  penaltyAmount: 100,
  currencyId: 1,
}

function mount(props = {}) {
  return shallowMount(PenaltyInput, {
    props: {
      value: defaultValue,
      order: 1,
      moduleName: 'request',
      values: [defaultValue],
      applyBreachPenalty: false,
      ...props,
    },
  })
}

describe('PenaltyInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without error', () => {
    expect(mount().exists()).toBe(true)
  })

  it('shows order number in template', () => {
    const wrapper = mount({ order: 2 })
    expect(wrapper.text()).toContain('2')
  })

  it('unitOptionMap contains minutes, hours, days options', () => {
    const wrapper = mount()
    const keys = wrapper.vm.unitOptionMap.map((o) => o.value)
    expect(keys).toContain('minutes')
    expect(keys).toContain('hours')
    expect(keys).toContain('days')
  })

  it('durationFormValidationRules includes required false for first item when durationTo is set', () => {
    const wrapper = mount({ order: 1, applyBreachPenalty: false })
    // required = !value.durationTo = !5 = false
    expect(wrapper.vm.durationFormValidationRules.required).toBe(false)
  })

  it('durationFormValidationRules includes required true for first item when durationTo is not set', () => {
    const valNoDurationTo = { ...defaultValue, durationTo: undefined }
    const wrapper = mount({
      order: 1,
      value: valNoDurationTo,
      values: [valNoDurationTo],
      applyBreachPenalty: false,
    })
    expect(wrapper.vm.durationFormValidationRules.required).toBe(true)
  })

  it('durationFormValidationRules nonzero is false for first item without applyBreachPenalty', () => {
    const wrapper = mount({ order: 1, applyBreachPenalty: false })
    expect(wrapper.vm.durationFormValidationRules.nonzero).toBe(false)
  })

  it('durationFormValidationRules nonzero is true for second item when applyBreachPenalty is false', () => {
    const wrapper = mount({ order: 2, applyBreachPenalty: false })
    expect(wrapper.vm.durationFormValidationRules.nonzero).toBe(true)
  })

  it('durationToValidationRules required is false when it is last item', () => {
    const wrapper = mount({ order: 1, values: [defaultValue] })
    expect(wrapper.vm.durationToValidationRules.required).toBe(false)
  })

  it('durationToValidationRules required is true when not last item', () => {
    const values = [defaultValue, { ...defaultValue, guid: 'p-guid-2' }]
    const wrapper = mount({ order: 1, values })
    expect(wrapper.vm.durationToValidationRules.required).toBe(true)
  })

  it('handleChange emits change event with merged value', () => {
    const wrapper = mount()
    wrapper.vm.handleChange({ penaltyAmount: 200 })
    const emitted = wrapper.emitted('change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].penaltyAmount).toBe(200)
    expect(emitted[0][0].guid).toBe('p-guid-1')
  })

  it('emits remove when remove button is clicked', async () => {
    const wrapper = mount()
    await wrapper.find('[aria-label="remove"]').trigger('click')
    expect(wrapper.emitted('remove')).toBeTruthy()
  })
})
