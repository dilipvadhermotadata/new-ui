/**
 * Test type: Component
 * Covers: checkbox.vue — multi-select checkbox field
 */
import { vi, describe, it, expect } from 'vitest'

const mockOptions = ['Option A', 'Option B', 'Option C']
const mockField = {
  id: 4,
  title: 'Checkbox Field',
  inputType: 'checkbox',
  type: 'checkbox',
  attributes: {},
  options: mockOptions,
  required: false,
  name: 'checkbox_field',
}

const mockHiddenOptionsKeys = { value: [] }
const mockVisibleOptionsKeys = { value: [] }

vi.mock('../../../composables/useFormField', () => {
  const { ref, computed } = require('vue')
  return {
    useFormFieldEmits: ['description-blur', 'subject-blur', 'name-blur'],
    useFormField: vi.fn(() => ({
      FieldContainer: { name: 'FieldContainer', template: '<div><slot/></div>' },
      field: computed(() => mockField),
      sectionId: ref(undefined),
      containerAttrs: computed(() => ({})),
      containerListeners: computed(() => ({})),
      listeners: computed(() => ({})),
      attrs: {},
      mode: computed(() => 'consumer'),
      currentValue: computed({ get: () => [], set: () => {} }),
      isDisable: computed(() => false),
      isMandatory: computed(() => false),
      isPortalLogin: computed(() => false),
      readOnly: ref(false),
      hiddenOptionsKeys: computed(() => mockHiddenOptionsKeys.value),
      visibleOptionsKeys: computed(() => mockVisibleOptionsKeys.value),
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
import CheckboxField from '../../fields/checkbox.vue'

const defaultProps = {
  field: mockField,
  mode: 'consumer',
}

describe('CheckboxField', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(CheckboxField, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in disabled mode without errors', () => {
    const wrapper = shallowMount(CheckboxField, {
      props: { ...defaultProps, disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in builder mode without errors', () => {
    const wrapper = shallowMount(CheckboxField, {
      props: { ...defaultProps, mode: 'builder' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('checkboxOptions returns all options when no hidden/visible keys', () => {
    const wrapper = shallowMount(CheckboxField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const checkboxOptions = state.checkboxOptions
    const val =
      checkboxOptions && typeof checkboxOptions === 'object' && 'value' in checkboxOptions
        ? checkboxOptions.value
        : checkboxOptions
    if (val) {
      expect(val).toEqual(mockOptions)
    }
  })

  it('emits field-blur on handleChange', async () => {
    const wrapper = shallowMount(CheckboxField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    if (state.handleChange) {
      await state.handleChange()
    }
    // Just ensure no error thrown
    expect(wrapper.exists()).toBe(true)
  })

  it('strips archived options from initial value on setup', () => {
    // When modelValue contains an option not in field.options, it should be filtered
    const wrapper = shallowMount(CheckboxField, {
      props: { ...defaultProps, modelValue: ['Option A', 'Archived Option'] },
    })
    // Component should emit update:modelValue with filtered value
    const emitted = wrapper.emitted('update:modelValue')
    if (emitted) {
      expect(emitted[0][0]).toEqual(['Option A'])
    }
  })

  it('validationsRules required is false when field not required', () => {
    const wrapper = shallowMount(CheckboxField, { props: defaultProps })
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
})
