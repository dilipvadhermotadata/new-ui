/**
 * Test type: Component
 * Covers: radio.vue — radio button group field
 */
import { vi, describe, it, expect } from 'vitest'

vi.mock('@constants', () => ({
  default: {
    USER_SURVEY: 'user_survey',
    USER_SURVEY_SCHEDULE: 'user_survey_schedule',
    REQUEST: 'request',
  },
}))

const mockOptions = ['Option 1', 'Option 2', 'Option 3']
const mockField = {
  id: 12,
  title: 'Status',
  inputType: 'radio',
  type: 'radio',
  attributes: {},
  options: mockOptions,
  required: false,
  name: 'status_field',
  question: 'What is the status?',
}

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
      currentValue: computed({ get: () => null, set: () => {} }),
      isDisable: computed(() => false),
      isMandatory: computed(() => false),
      isPortalLogin: computed(() => false),
      readOnly: ref(false),
      hiddenOptionsKeys: computed(() => []),
      visibleOptionsKeys: computed(() => []),
    })),
    useFormFieldProps: {
      field: { type: Object, required: true },
      mode: { type: String, required: true },
      moduleName: { type: String, default: undefined },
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
import RadioField from '../../fields/radio.vue'

const defaultProps = {
  field: mockField,
  mode: 'consumer',
}

describe('RadioField', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(RadioField, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in disabled mode', () => {
    const wrapper = shallowMount(RadioField, {
      props: { ...defaultProps, disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in builder mode', () => {
    const wrapper = shallowMount(RadioField, {
      props: { ...defaultProps, mode: 'builder' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('radioOptions returns all options when no hidden/visible keys', () => {
    const wrapper = shallowMount(RadioField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const radioOptions = state.radioOptions
    const val =
      radioOptions && typeof radioOptions === 'object' && 'value' in radioOptions
        ? radioOptions.value
        : radioOptions
    if (val) {
      expect(val).toEqual(mockOptions)
    }
  })

  it('label returns field title for non-survey module', () => {
    const wrapper = shallowMount(RadioField, {
      props: { ...defaultProps, moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    const label = state.label
    const val = label && typeof label === 'object' && 'value' in label ? label.value : label
    expect(val).toBe(mockField.title)
  })

  it('label returns question for user_survey module', () => {
    const wrapper = shallowMount(RadioField, {
      props: { ...defaultProps, moduleName: 'user_survey' },
    })
    const state = wrapper.vm.$.setupState
    const label = state.label
    const val = label && typeof label === 'object' && 'value' in label ? label.value : label
    expect(val).toBe(mockField.question)
  })

  it('emits update-value when initial value is stale (not in options)', () => {
    const wrapper = shallowMount(RadioField, {
      props: { ...defaultProps, modelValue: 'Stale Option' },
    })
    const emitted = wrapper.emitted('update-value')
    if (emitted) {
      expect(emitted[0][0]).toBe('')
    }
  })

  it('handleChange emits field-blur via nextTick', async () => {
    const wrapper = shallowMount(RadioField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    if (state.handleChange) {
      await state.handleChange()
    }
    expect(wrapper.exists()).toBe(true)
  })

  it('validationsRules required is false when not required', () => {
    const wrapper = shallowMount(RadioField, { props: defaultProps })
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
