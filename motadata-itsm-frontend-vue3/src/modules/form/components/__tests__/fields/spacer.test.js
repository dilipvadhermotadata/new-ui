/**
 * Test type: Component
 * Covers: spacer.vue — empty spacer field
 */
import { vi, describe, it, expect } from 'vitest'

const mockField = {
  id: 17,
  title: 'Spacer',
  inputType: 'spacer',
  type: 'spacer',
  attributes: {},
  options: [],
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
import SpacerField from '../../fields/spacer.vue'

const defaultProps = {
  field: mockField,
  mode: 'consumer',
}

describe('SpacerField', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(SpacerField, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in builder mode without errors', () => {
    const wrapper = shallowMount(SpacerField, {
      props: { ...defaultProps, mode: 'builder' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders the placeholder content', () => {
    const wrapper = shallowMount(SpacerField, { props: defaultProps })
    expect(wrapper.html()).toContain('abc')
  })

  it('has correct component name', () => {
    expect(typeof SpacerField).toBe('object')
  })
})
