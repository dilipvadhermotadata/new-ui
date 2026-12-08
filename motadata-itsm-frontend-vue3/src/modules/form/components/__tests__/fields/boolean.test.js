/**
 * Test type: Component
 * Covers: boolean.vue — boolean (true/false) custom field
 */
import { vi, describe, it, expect } from 'vitest'

vi.mock('@constants', () => ({
  default: {
    USER_SURVEY: 'user_survey',
    USER_SURVEY_SCHEDULE: 'user_survey_schedule',
    REQUEST: 'request',
    PROJECT: 'project',
    TASK: 'task',
    CURRENT_DATE_VALUE: 'CURRENT_DATE',
  },
}))

const mockField = {
  id: 3,
  title: 'Active',
  inputType: 'boolean',
  type: 'boolean',
  attributes: {},
  options: [],
  question: 'Is active?',
  required: false,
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
    })),
    useFormFieldProps: {
      field: { type: Object, required: true },
      mode: { type: String, required: true },
      disabled: { type: Boolean, default: false },
      moduleName: { type: String, default: undefined },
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

vi.mock('../../data-picker/boolean-data-picker.vue', () => ({
  default: { name: 'BooleanDataPicker', template: '<div class="stub-boolean-picker" />' },
}))

import { shallowMount } from '@vue/test-utils'
import BooleanField from '../../fields/boolean.vue'

const defaultProps = {
  field: mockField,
  mode: 'consumer',
}

describe('BooleanField', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(BooleanField, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in builder mode without errors', () => {
    const wrapper = shallowMount(BooleanField, {
      props: { ...defaultProps, mode: 'builder' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in disabled mode without errors', () => {
    const wrapper = shallowMount(BooleanField, {
      props: { ...defaultProps, disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('computes label as field title for non-survey modules', () => {
    const wrapper = shallowMount(BooleanField, {
      props: { ...defaultProps, moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    const label = state.label
    const val = label && typeof label === 'object' && 'value' in label ? label.value : label
    expect(val).toBe(mockField.title)
  })

  it('computes label as question for user_survey module', () => {
    const wrapper = shallowMount(BooleanField, {
      props: { ...defaultProps, moduleName: 'user_survey' },
    })
    const state = wrapper.vm.$.setupState
    const label = state.label
    const val = label && typeof label === 'object' && 'value' in label ? label.value : label
    expect(val).toBe(mockField.question)
  })

  it('computes label as question for user_survey_schedule module', () => {
    const wrapper = shallowMount(BooleanField, {
      props: { ...defaultProps, moduleName: 'user_survey_schedule' },
    })
    const state = wrapper.vm.$.setupState
    const label = state.label
    const val = label && typeof label === 'object' && 'value' in label ? label.value : label
    expect(val).toBe(mockField.question)
  })
})
