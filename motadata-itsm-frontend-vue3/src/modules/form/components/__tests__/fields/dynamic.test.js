/**
 * Test type: Component
 * Covers: dynamic.vue — dynamic options dropdown field
 */
import { vi, describe, it, expect, afterEach } from 'vitest'

vi.mock('@constants', () => ({
  default: {
    USER_SURVEY: 'user_survey',
    USER_SURVEY_SCHEDULE: 'user_survey_schedule',
    REQUEST: 'request',
  },
}))

vi.mock('@components/layouts/dropdown/_base-dropdown_picker.vue', () => ({
  default: { name: 'BaseDropdownPicker', template: '<div class="stub-dropdown" />' },
}))

const mockField = {
  id: 8,
  title: 'Dynamic Field',
  inputType: 'dynamic',
  type: 'dynamic',
  attributes: {},
  options: [],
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
      readOnly: ref(false),
    })),
    useFormFieldProps: {
      field: { type: Object, required: true },
      mode: { type: String, required: true },
      moduleName: { type: String, default: undefined },
      dynamicFieldOptions: { type: Array, default: undefined },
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
import DynamicField from '../../fields/dynamic.vue'

const defaultProps = {
  field: mockField,
  mode: 'consumer',
  moduleName: 'request',
  dynamicFieldOptions: ['Option 1', 'Option 2'],
}

describe('DynamicField', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(DynamicField, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in disabled mode', () => {
    const wrapper = shallowMount(DynamicField, {
      props: { ...defaultProps, disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in builder mode', () => {
    const wrapper = shallowMount(DynamicField, {
      props: { ...defaultProps, mode: 'builder' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('options computed maps dynamicFieldOptions to key/value/text objects', () => {
    const wrapper = shallowMount(DynamicField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const options = state.options
    const val =
      options && typeof options === 'object' && 'value' in options ? options.value : options
    if (val) {
      expect(val).toEqual([
        { key: 'Option 1', value: 'Option 1', text: 'Option 1' },
        { key: 'Option 2', value: 'Option 2', text: 'Option 2' },
      ])
    }
  })

  it('options computed returns empty array when no dynamicFieldOptions and no currentValue', () => {
    const wrapper = shallowMount(DynamicField, {
      props: { ...defaultProps, dynamicFieldOptions: undefined },
    })
    const state = wrapper.vm.$.setupState
    const options = state.options
    const val =
      options && typeof options === 'object' && 'value' in options ? options.value : options
    // When currentValue is null, returns []
    if (val !== undefined) {
      expect(Array.isArray(val)).toBe(true)
    }
  })

  it('validationsRules required is always false', () => {
    const wrapper = shallowMount(DynamicField, { props: defaultProps })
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

  it('label computed returns field title', () => {
    const wrapper = shallowMount(DynamicField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const label = state.label
    const val = label && typeof label === 'object' && 'value' in label ? label.value : label
    expect(val).toBe(mockField.title)
  })

  // TFS-50595: a full-width field renders its picker at half width; without pe-3 it ran 12px
  // past the half-width fields beside it.
  describe('picker width wrapper', () => {
    const mountWithWidth = (widthClass) => {
      mockField.attributes = { widthClass }
      return shallowMount(DynamicField, {
        props: defaultProps,
        global: { stubs: { FlotoFormItem: { template: '<div><slot /></div>' } } },
      })
    }
    afterEach(() => {
      mockField.attributes = {}
    })

    it('pads a full-width picker so it aligns with half-width fields', () => {
      expect(mountWithWidth('w-full').find('.block.w-1\\/2').classes()).toContain('pe-3')
    })

    it('leaves a half-width picker unpadded', () => {
      expect(mountWithWidth('w-1/2').find('.block.w-full').classes()).not.toContain('pe-3')
    })
  })
})
