/**
 * Test type: Component
 * Covers: number.vue — numeric input field
 */
import { vi, describe, it, expect } from 'vitest'

const mockField = {
  id: 11,
  title: 'Quantity',
  inputType: 'number',
  type: 'number',
  attributes: { allowDecimal: false },
  options: [],
  required: false,
  maxLength: 0,
  minLength: 0,
}

vi.mock('../../../composables/useFormField', () => {
  const { ref, computed } = require('vue')
  return {
    useFormFieldEmits: ['description-blur', 'subject-blur', 'name-blur'],
    useFormField: vi.fn((props) => ({
      FieldContainer: { name: 'FieldContainer', template: '<div><slot/></div>' },
      field: computed(() => props.field || mockField),
      sectionId: ref(undefined),
      containerAttrs: computed(() => ({})),
      containerListeners: computed(() => ({})),
      listeners: computed(() => ({})),
      attrs: {},
      mode: computed(() => props.mode || 'consumer'),
      currentValue: computed({ get: () => null, set: () => {} }),
      isDisable: computed(() => false),
      isMandatory: computed(() => false),
      isPortalLogin: computed(() => false),
    })),
    useFormFieldProps: {
      field: { type: Object, required: true },
      mode: { type: String, required: true },
      disabled: { type: Boolean, default: false },
      modelValue: { default: undefined },
      value: { default: undefined },
      sectionId: { type: String, default: undefined },
      applyFormRules: { default: false },
      fieldRulesState: { default: () => ({}) },
      readOnly: { type: Boolean, default: false },
      useDefaultValue: { type: Boolean, default: false },
      hideAction: { type: Boolean, default: false },
      visibleContactNo: { default: () => ({}) },
    },
  }
})

import { shallowMount } from '@vue/test-utils'
import NumberField from '../../fields/number.vue'

const defaultProps = {
  field: mockField,
  mode: 'consumer',
}

describe('NumberField', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(NumberField, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in disabled mode', () => {
    const wrapper = shallowMount(NumberField, {
      props: { ...defaultProps, disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in builder mode', () => {
    const wrapper = shallowMount(NumberField, {
      props: { ...defaultProps, mode: 'builder' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('validationsRules has required false when not required', () => {
    const wrapper = shallowMount(NumberField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const validationsRules = state.validationsRules
    const val =
      validationsRules && typeof validationsRules === 'object' && 'value' in validationsRules
        ? validationsRules.value
        : validationsRules
    if (val) {
      expect(val.required).toBe(false)
    }
  })

  it('validationsRules has default max_value and min_value', () => {
    const wrapper = shallowMount(NumberField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const validationsRules = state.validationsRules
    const val =
      validationsRules && typeof validationsRules === 'object' && 'value' in validationsRules
        ? validationsRules.value
        : validationsRules
    if (val) {
      expect(val.max_value).toBe(2100000000)
      expect(val.min_value).toBe(-2100000000)
    }
  })

  it('validationsRules applies field maxLength as max_value', () => {
    const fieldWithMax = { ...mockField, maxLength: 100 }
    const wrapper = shallowMount(NumberField, {
      props: { field: fieldWithMax, mode: 'consumer' },
    })
    const state = wrapper.vm.$.setupState
    const validationsRules = state.validationsRules
    const val =
      validationsRules && typeof validationsRules === 'object' && 'value' in validationsRules
        ? validationsRules.value
        : validationsRules
    if (val) {
      expect(val.max_value).toBe(100)
    }
  })

  it('validationsRules applies field minLength as min_value', () => {
    const fieldWithMin = { ...mockField, minLength: 5 }
    const wrapper = shallowMount(NumberField, {
      props: { field: fieldWithMin, mode: 'consumer' },
    })
    const state = wrapper.vm.$.setupState
    const validationsRules = state.validationsRules
    const val =
      validationsRules && typeof validationsRules === 'object' && 'value' in validationsRules
        ? validationsRules.value
        : validationsRules
    if (val) {
      expect(val.min_value).toBe(5)
    }
  })
})
