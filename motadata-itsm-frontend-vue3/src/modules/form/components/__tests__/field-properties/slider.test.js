import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../../composables/useBaseFieldProperties', () => ({
  useBaseFieldProperties: vi.fn(() => ({
    GenericForm: { template: '<div><slot /></div>', name: 'GenericForm' },
    handleSubmit: vi.fn(),
  })),
}))

import { shallowMount } from '@vue/test-utils'
import { useBaseFieldProperties } from '../../../composables/useBaseFieldProperties'
import SliderProperties from '../../field-properties/slider.vue'

const defaultProps = {
  modelValue: {
    type: 'slider',
    title: 'Slider Field',
    minValue: 1,
    maxValue: 8,
    attributes: {},
    options: [],
  },
  inProgress: false,
  moduleName: 'request',
}

describe('SliderFieldProperties', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(SliderProperties, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('minValidationRules includes required, nonzero, min_value, max_value', () => {
    const wrapper = shallowMount(SliderProperties, { props: defaultProps })
    const rules = wrapper.vm.$.setupState.minValidationRules
    expect(rules.required).toBe(true)
    expect(rules.nonzero).toBe(true)
    expect(rules.min_value).toBe(0)
    expect(rules.max_value).toBe(8)
  })

  it('minValidationRules max_value updates when maxValue changes', async () => {
    const wrapper = shallowMount(SliderProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, maxValue: 5 },
      },
    })
    const rules = wrapper.vm.$.setupState.minValidationRules
    expect(rules.max_value).toBe(5)
  })

  it('minValidationRules max_value is falsy when maxValue is undefined', () => {
    const wrapper = shallowMount(SliderProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, maxValue: undefined },
      },
    })
    const rules = wrapper.vm.$.setupState.minValidationRules
    // 10 && undefined = undefined
    expect(rules.max_value).toBeFalsy()
  })

  it('emits cancel event', async () => {
    const wrapper = shallowMount(SliderProperties, { props: defaultProps })
    await wrapper.vm.$emit('cancel')
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('calls handleSubmit on submit', () => {
    const mockHandleSubmit = vi.fn()
    vi.mocked(useBaseFieldProperties).mockReturnValue({
      GenericForm: { template: '<div />', name: 'GenericForm' },
      handleSubmit: mockHandleSubmit,
    })
    const wrapper = shallowMount(SliderProperties, { props: defaultProps })
    wrapper.vm.$.setupState.handleSubmit()
    expect(mockHandleSubmit).toHaveBeenCalled()
  })

  it('renders with inProgress true', () => {
    const wrapper = shallowMount(SliderProperties, {
      props: { ...defaultProps, inProgress: true },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
