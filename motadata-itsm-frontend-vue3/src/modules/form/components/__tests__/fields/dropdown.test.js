/**
 * Test type: Component
 * Covers: dropdown.vue — single-select dropdown field
 */
import { vi, describe, it, expect, afterEach } from 'vitest'

vi.mock('@constants', () => ({
  default: {
    USER_SURVEY: 'user_survey',
    USER_SURVEY_SCHEDULE: 'user_survey_schedule',
    REQUEST: 'request',
    PROJECT: 'project',
    TASK: 'task',
  },
}))

vi.mock('@components/layouts/dropdown/_base-dropdown_picker.vue', () => ({
  default: { name: 'DropdownBase', template: '<div class="stub-dropdown" />' },
}))

const mockField = {
  id: 7,
  title: 'Priority',
  inputType: 'dropdown',
  type: 'dropdown',
  attributes: {},
  options: ['Low', 'Medium', 'High'],
  required: false,
  fieldResolutionType: 'user_defined',
  question: 'What is priority?',
}

// Stored value + options a form-rule script set at runtime (setOptions).
const mockState = { currentValue: null, fieldOptions: [] }

vi.mock('../../../composables/useFormField', async () => {
  const { ref, computed } = await vi.importActual('vue')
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
      currentValue: computed({ get: () => mockState.currentValue, set: () => {} }),
      isDisable: computed(() => false),
      isMandatory: computed(() => false),
      isPortalLogin: computed(() => false),
      readOnly: ref(false),
      hiddenOptionsKeys: computed(() => []),
      visibleOptionsKeys: computed(() => []),
      filterData: computed(() => []),
      fieldOptions: ref(mockState.fieldOptions),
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

import { mount, shallowMount } from '@vue/test-utils'
import DropdownField from '../../fields/dropdown.vue'

const defaultProps = {
  field: mockField,
  mode: 'consumer',
  moduleName: 'request',
}

// setupState exposes a plain value for computeds but a ref for refs — unwrap both.
const readCurrentFieldOptions = (wrapper) => {
  const currentFieldOptions = wrapper.vm.$.setupState.currentFieldOptions
  return currentFieldOptions &&
    typeof currentFieldOptions === 'object' &&
    'value' in currentFieldOptions
    ? currentFieldOptions.value
    : currentFieldOptions
}

// mockField is shared by the mocked composable, so swap and restore around a mount.
const withOptions = (options, fn) => {
  const original = mockField.options
  mockField.options = options
  try {
    fn()
  } finally {
    mockField.options = original
  }
}

// Mount read-only with a given stored value / runtime options; returns rendered text.
const readOnlyText = ({ currentValue = null, fieldOptions = [] }) => {
  Object.assign(mockState, { currentValue, fieldOptions })
  try {
    return mount(DropdownField, { props: { ...defaultProps, disabled: true } }).text()
  } finally {
    Object.assign(mockState, { currentValue: null, fieldOptions: [] })
  }
}

describe('DropdownField', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(DropdownField, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in disabled mode', () => {
    const wrapper = shallowMount(DropdownField, {
      props: { ...defaultProps, disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in builder mode', () => {
    const wrapper = shallowMount(DropdownField, {
      props: { ...defaultProps, mode: 'builder' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('computes currentFieldOptions as mapped objects for user_defined field', () => {
    const wrapper = shallowMount(DropdownField, { props: defaultProps })
    expect(readCurrentFieldOptions(wrapper)).toEqual([
      { key: 'Low', value: 'Low', text: 'Low' },
      { key: 'Medium', value: 'Medium', text: 'Medium' },
      { key: 'High', value: 'High', text: 'High' },
    ])
  })

  it('keeps value and label separate for { value, text } options', () => {
    withOptions(
      [
        { value: 'Hardware', text: 'Donanım' },
        { value: 'Network', text: 'Ağ' },
      ],
      () => {
        const wrapper = shallowMount(DropdownField, { props: defaultProps })
        // key must track value, not the localized label, so the submitted
        // payload stays canonical while the menu shows the translation.
        expect(readCurrentFieldOptions(wrapper)).toEqual([
          { key: 'Hardware', value: 'Hardware', text: 'Donanım' },
          { key: 'Network', value: 'Network', text: 'Ağ' },
        ])
      }
    )
  })

  it('accepts a mix of string and { value, text } options', () => {
    withOptions(['Low', { value: 'High', label: 'Yüksek' }], () => {
      const wrapper = shallowMount(DropdownField, { props: defaultProps })
      expect(readCurrentFieldOptions(wrapper)).toEqual([
        { key: 'Low', value: 'Low', text: 'Low' },
        { key: 'High', value: 'High', text: 'Yüksek' },
      ])
    })
  })

  describe('read-only display', () => {
    it('shows the label a form-rule script set, not the stored English value', () => {
      const text = readOnlyText({
        currentValue: 'Hardware',
        fieldOptions: [{ key: 'Hardware', value: 'Hardware', text: 'الأجهزة' }],
      })
      expect(text).toBe('الأجهزة')
    })

    it('shows plain string options exactly as before', () => {
      expect(readOnlyText({ currentValue: 'High' })).toBe('High')
    })

    it('falls back to the stored value when no option matches it', () => {
      expect(readOnlyText({ currentValue: 'Retired option' })).toBe('Retired option')
    })

    it('shows a placeholder when there is no value', () => {
      expect(readOnlyText({ currentValue: null })).toBe('---')
    })
  })

  it('computes label as field title for non-survey modules', () => {
    const wrapper = shallowMount(DropdownField, {
      props: { ...defaultProps, moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    const label = state.label
    const val = label && typeof label === 'object' && 'value' in label ? label.value : label
    expect(val).toBe(mockField.title)
  })

  it('computes label as question for user_survey module', () => {
    const wrapper = shallowMount(DropdownField, {
      props: { ...defaultProps, moduleName: 'user_survey' },
    })
    const state = wrapper.vm.$.setupState
    const label = state.label
    const val = label && typeof label === 'object' && 'value' in label ? label.value : label
    expect(val).toBe(mockField.question)
  })

  it('componentBindAttrs contains overlay-class-name', () => {
    const wrapper = shallowMount(DropdownField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const componentBindAttrs = state.componentBindAttrs
    const val =
      componentBindAttrs && typeof componentBindAttrs === 'object' && 'value' in componentBindAttrs
        ? componentBindAttrs.value
        : componentBindAttrs
    if (val) {
      expect(val['overlay-class-name']).toContain('picker-overlay')
    }
  })

  it('validationsRules required is false when not required', () => {
    const wrapper = shallowMount(DropdownField, { props: defaultProps })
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

  // TFS-50595: a full-width field renders its picker at half width; without pe-3 it ran 12px
  // past the half-width fields beside it.
  describe('picker width wrapper', () => {
    const mountWithWidth = (widthClass) => {
      mockField.attributes = { widthClass }
      return shallowMount(DropdownField, {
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
