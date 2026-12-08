/**
 * Test type: Component
 * Covers: rating.vue — star rating field
 */
import { vi, describe, it, expect } from 'vitest'

vi.mock('@constants', () => ({
  default: {
    USER_SURVEY: 'user_survey',
    USER_SURVEY_SCHEDULE: 'user_survey_schedule',
    REQUEST: 'request',
  },
}))

vi.mock('@components/rating-picker.vue', () => ({
  default: { name: 'RatingPicker', template: '<div class="stub-rating-picker" />' },
}))

const mockField = {
  id: 13,
  title: 'Rating',
  inputType: 'rating',
  type: 'rating',
  attributes: { allowHalf: false },
  options: [],
  required: false,
  maxRating: 5,
  ratingType: 'star',
  ratingScales: [],
  question: 'Rate your experience?',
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
      currentValue: computed({ get: () => 0, set: () => {} }),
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
import RatingField from '../../fields/rating.vue'

const defaultProps = {
  field: mockField,
  mode: 'consumer',
}

describe('RatingField', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(RatingField, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in disabled mode', () => {
    const wrapper = shallowMount(RatingField, {
      props: { ...defaultProps, disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in builder mode', () => {
    const wrapper = shallowMount(RatingField, {
      props: { ...defaultProps, mode: 'builder' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('label returns field title for non-survey module', () => {
    const wrapper = shallowMount(RatingField, {
      props: { ...defaultProps, moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    const label = state.label
    const val = label && typeof label === 'object' && 'value' in label ? label.value : label
    expect(val).toBe(mockField.title)
  })

  it('label returns question for user_survey module', () => {
    const wrapper = shallowMount(RatingField, {
      props: { ...defaultProps, moduleName: 'user_survey' },
    })
    const state = wrapper.vm.$.setupState
    const label = state.label
    const val = label && typeof label === 'object' && 'value' in label ? label.value : label
    expect(val).toBe(mockField.question)
  })

  it('label returns question for user_survey_schedule module', () => {
    const wrapper = shallowMount(RatingField, {
      props: { ...defaultProps, moduleName: 'user_survey_schedule' },
    })
    const state = wrapper.vm.$.setupState
    const label = state.label
    const val = label && typeof label === 'object' && 'value' in label ? label.value : label
    expect(val).toBe(mockField.question)
  })
})
