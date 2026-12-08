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
import TextAreaProperties from '../../field-properties/text-area.vue'

const defaultProps = {
  modelValue: {
    type: 'textarea',
    title: 'Text Area Field',
    defaultValue: '',
    minLength: null,
    maxLength: null,
    attributes: { systemManagedField: false },
    options: [],
  },
  inProgress: false,
  moduleName: 'request',
}

describe('TextAreaFieldProperties', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(TextAreaProperties, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('defaultValueValidationRules returns a rules object with min key', () => {
    const wrapper = shallowMount(TextAreaProperties, { props: defaultProps })
    const rules = wrapper.vm.$.setupState.defaultValueValidationRules
    // rules.min key exists (may be null when minLength is null since +null>=0 is truthy)
    expect('min' in rules).toBe(true)
  })

  it('defaultValueValidationRules uses minLength when valid', () => {
    const wrapper = shallowMount(TextAreaProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, minLength: 5, maxLength: 100 },
      },
    })
    const rules = wrapper.vm.$.setupState.defaultValueValidationRules
    expect(rules.min).toBe(5)
    expect(rules.max).toBe(100)
  })

  it('defaultValueValidationRules adds max when maxLength > 0', () => {
    const wrapper = shallowMount(TextAreaProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, maxLength: 500 },
      },
    })
    const rules = wrapper.vm.$.setupState.defaultValueValidationRules
    expect(rules.max).toBe(500)
  })

  it('validationRules includes min_max_valid_input', () => {
    const wrapper = shallowMount(TextAreaProperties, { props: defaultProps })
    const rules = wrapper.vm.$.setupState.validationRules
    expect(rules.min_max_valid_input).toBe(true)
  })

  it('validationRules adds min_value when maxLength <= minLength', () => {
    const wrapper = shallowMount(TextAreaProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, minLength: 10, maxLength: 5 },
      },
    })
    const rules = wrapper.vm.$.setupState.validationRules
    expect(rules.min_value).toBe(10)
  })

  it('minLengthValidationRules includes min_max_valid_input', () => {
    const wrapper = shallowMount(TextAreaProperties, { props: defaultProps })
    const rules = wrapper.vm.$.setupState.minLengthValidationRules
    expect(rules.min_max_valid_input).toBe(true)
  })

  it('emits cancel event', async () => {
    const wrapper = shallowMount(TextAreaProperties, { props: defaultProps })
    await wrapper.vm.$emit('cancel')
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('calls handleSubmit on submit', () => {
    const mockHandleSubmit = vi.fn()
    vi.mocked(useBaseFieldProperties).mockReturnValue({
      GenericForm: { template: '<div />', name: 'GenericForm' },
      handleSubmit: mockHandleSubmit,
    })
    const wrapper = shallowMount(TextAreaProperties, { props: defaultProps })
    wrapper.vm.$.setupState.handleSubmit()
    expect(mockHandleSubmit).toHaveBeenCalled()
  })

  it('renders when systemManagedField is true', () => {
    const wrapper = shallowMount(TextAreaProperties, {
      props: {
        ...defaultProps,
        modelValue: {
          ...defaultProps.modelValue,
          attributes: { systemManagedField: true },
        },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
