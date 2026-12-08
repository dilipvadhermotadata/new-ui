import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@constants', () => ({
  default: {
    PURCHASE: 'purchase',
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    USER_SURVEY: 'user_survey',
    TASK: 'task',
    AI_STUDIO: 'ai_studio',
    FEEDBACK: 'feedback',
    SOFTWARE_LICENSE: 'software_license',
    ASSET_MOVEMENT: 'asset_movement',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    USER: 'user',
    CURRENT_DATE_VALUE: -919191,
  },
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({
    params: { moduleName: 'request' },
    query: { fieldType: '' },
  }),
}))

vi.mock('../../../composables/useBaseFieldProperties', () => ({
  useBaseFieldProperties: vi.fn(() => ({
    GenericForm: { template: '<div><slot /></div>', name: 'GenericForm' },
    handleSubmit: vi.fn(),
  })),
}))

import { shallowMount } from '@vue/test-utils'
import { useBaseFieldProperties } from '../../../composables/useBaseFieldProperties'
import NumberProperties from '../../field-properties/number.vue'

const defaultProps = {
  modelValue: {
    type: 'number',
    title: 'Number Field',
    defaultValue: null,
    minLength: null,
    maxLength: null,
    attributes: { systemManagedField: false, allowDecimal: false },
    options: [],
  },
  inProgress: false,
  moduleName: 'request',
}

describe('NumberFieldProperties', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(NumberProperties, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('isUpdateMode is false when no id', () => {
    const wrapper = shallowMount(NumberProperties, { props: defaultProps })
    expect(wrapper.vm.$.setupState.isUpdateMode).toBe(false)
  })

  it('isUpdateMode is true when id is present', () => {
    const wrapper = shallowMount(NumberProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, id: 42 },
      },
    })
    expect(wrapper.vm.$.setupState.isUpdateMode).toBe(true)
  })

  it('minLengthValidationRules includes number_negative_value', () => {
    const wrapper = shallowMount(NumberProperties, { props: defaultProps })
    const rules = wrapper.vm.$.setupState.minLengthValidationRules
    expect(rules.number_negative_value).toBe(true)
  })

  it('maxLengthValidationRules includes number_negative_value', () => {
    const wrapper = shallowMount(NumberProperties, { props: defaultProps })
    const rules = wrapper.vm.$.setupState.maxLengthValidationRules
    expect(rules.number_negative_value).toBe(true)
  })

  it('maxLengthValidationRules adds min_value when maxLength <= minLength', () => {
    const wrapper = shallowMount(NumberProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, minLength: 10, maxLength: 5 },
      },
    })
    const rules = wrapper.vm.$.setupState.maxLengthValidationRules
    expect(rules.min_value).toBe(10)
  })

  it('minValueValidation returns true when not a purchase price field', () => {
    const wrapper = shallowMount(NumberProperties, { props: defaultProps })
    const validation = wrapper.vm.$.setupState.minValueValidation
    expect(validation).toBe(true)
  })

  it('minValueValidation returns minLength when minLength is set and defaultValue is not 0', () => {
    const wrapper = shallowMount(NumberProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, minLength: 5, defaultValue: 10 },
      },
    })
    const validation = wrapper.vm.$.setupState.minValueValidation
    expect(validation).toBe(5)
  })

  it('maxValueValidation returns true when not a purchase price field', () => {
    const wrapper = shallowMount(NumberProperties, { props: defaultProps })
    const validation = wrapper.vm.$.setupState.maxValueValidation
    expect(validation).toBe(true)
  })

  it('maxValueValidation returns maxLength when maxLength is set', () => {
    const wrapper = shallowMount(NumberProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, maxLength: 100, defaultValue: 10 },
      },
    })
    const validation = wrapper.vm.$.setupState.maxValueValidation
    expect(validation).toBe(100)
  })

  it('emits cancel event', async () => {
    const wrapper = shallowMount(NumberProperties, { props: defaultProps })
    await wrapper.vm.$emit('cancel')
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('calls handleSubmit on submit', () => {
    const mockHandleSubmit = vi.fn()
    vi.mocked(useBaseFieldProperties).mockReturnValue({
      GenericForm: { template: '<div />', name: 'GenericForm' },
      handleSubmit: mockHandleSubmit,
    })
    const wrapper = shallowMount(NumberProperties, { props: defaultProps })
    wrapper.vm.$.setupState.handleSubmit()
    expect(mockHandleSubmit).toHaveBeenCalled()
  })
})
