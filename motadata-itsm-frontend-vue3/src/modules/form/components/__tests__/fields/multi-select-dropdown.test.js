/**
 * Test type: Component
 * Covers: multi-select-dropdown.vue — multi-select dropdown field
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
  default: { name: 'DropdownBase', template: '<div class="stub-dropdown" />' },
}))

const mockField = {
  id: 10,
  title: 'Tags',
  inputType: 'multiSelectDropdown',
  type: 'multiSelectDropdown',
  attributes: {},
  options: ['Tag1', 'Tag2', 'Tag3'],
  required: false,
  fieldResolutionType: 'user_defined',
  question: 'Select tags?',
}

// Stored values + options a form-rule script set at runtime (setOptions).
const mockState = { currentValue: [], fieldOptions: [] }

vi.mock('../../../composables/useFormField', async () => {
  const { ref, computed } = await vi.importActual('vue')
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
import MultiSelectDropdownField from '../../fields/multi-select-dropdown.vue'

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

// Mount read-only with given stored values / runtime options; returns rendered text.
const readOnlyText = ({ currentValue = [], fieldOptions = [] }) => {
  Object.assign(mockState, { currentValue, fieldOptions })
  try {
    return mount(MultiSelectDropdownField, { props: { ...defaultProps, disabled: true } }).text()
  } finally {
    Object.assign(mockState, { currentValue: [], fieldOptions: [] })
  }
}

describe('MultiSelectDropdownField', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(MultiSelectDropdownField, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in disabled mode', () => {
    const wrapper = shallowMount(MultiSelectDropdownField, {
      props: { ...defaultProps, disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in builder mode', () => {
    const wrapper = shallowMount(MultiSelectDropdownField, {
      props: { ...defaultProps, mode: 'builder' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('currentFieldOptions maps options to key/value/text objects', () => {
    const wrapper = shallowMount(MultiSelectDropdownField, { props: defaultProps })
    expect(readCurrentFieldOptions(wrapper)).toEqual([
      { key: 'Tag1', value: 'Tag1', text: 'Tag1' },
      { key: 'Tag2', value: 'Tag2', text: 'Tag2' },
      { key: 'Tag3', value: 'Tag3', text: 'Tag3' },
    ])
  })

  it('keeps value and label separate for { value, text } options', () => {
    withOptions(
      [
        { value: 'Hardware', text: 'Donanım' },
        { value: 'Network', text: 'Ağ' },
      ],
      () => {
        const wrapper = shallowMount(MultiSelectDropdownField, { props: defaultProps })
        // Multi-select submits an array of keys, so key must stay the canonical value.
        expect(readCurrentFieldOptions(wrapper)).toEqual([
          { key: 'Hardware', value: 'Hardware', text: 'Donanım' },
          { key: 'Network', value: 'Network', text: 'Ağ' },
        ])
      }
    )
  })

  describe('read-only display', () => {
    it('shows the labels a form-rule script set, not the stored English values', () => {
      const text = readOnlyText({
        currentValue: ['Hardware', 'Network'],
        fieldOptions: [
          { key: 'Hardware', value: 'Hardware', text: 'الأجهزة' },
          { key: 'Network', value: 'Network', text: 'الشبكة' },
        ],
      })
      expect(text).toBe('الأجهزة, الشبكة')
    })

    it('shows plain string options exactly as before', () => {
      expect(readOnlyText({ currentValue: ['Tag1', 'Tag3'] })).toBe('Tag1, Tag3')
    })

    it('falls back to the stored value for any value with no matching option', () => {
      expect(readOnlyText({ currentValue: ['Tag1', 'Retired'] })).toBe('Tag1, Retired')
    })

    it('shows a placeholder when nothing is selected', () => {
      expect(readOnlyText({ currentValue: [] })).toBe('---')
    })
  })

  it('label computed returns field title for non-survey module', () => {
    const wrapper = shallowMount(MultiSelectDropdownField, {
      props: { ...defaultProps, moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    const label = state.label
    const val = label && typeof label === 'object' && 'value' in label ? label.value : label
    expect(val).toBe(mockField.title)
  })

  it('label computed returns question for user_survey module', () => {
    const wrapper = shallowMount(MultiSelectDropdownField, {
      props: { ...defaultProps, moduleName: 'user_survey' },
    })
    const state = wrapper.vm.$.setupState
    const label = state.label
    const val = label && typeof label === 'object' && 'value' in label ? label.value : label
    expect(val).toBe(mockField.question)
  })

  it('componentBindAttrs excludes options for system pickers', () => {
    const systemField = {
      ...mockField,
      fieldResolutionType: 'system_field',
      fieldReferenceType: 'technician',
    }
    const wrapper = shallowMount(MultiSelectDropdownField, {
      props: { ...defaultProps, field: systemField },
    })
    const state = wrapper.vm.$.setupState
    const componentBindAttrs = state.componentBindAttrs
    const val =
      componentBindAttrs && typeof componentBindAttrs === 'object' && 'value' in componentBindAttrs
        ? componentBindAttrs.value
        : componentBindAttrs
    if (val) {
      expect(val.options).toBeUndefined()
    }
  })

  it('validationsRules has required and nonzero false when not required', () => {
    const wrapper = shallowMount(MultiSelectDropdownField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const validationsRules = state.validationsRules
    const val =
      validationsRules && typeof validationsRules === 'object' && 'value' in validationsRules
        ? validationsRules.value
        : validationsRules
    if (val) {
      expect(val.required).toBe(false)
      expect(val.nonzero).toBe(false)
    }
  })

  // TFS-50595: a full-width field renders its picker at half width; without pe-3 it ran 12px
  // past the half-width fields beside it.
  describe('picker width wrapper', () => {
    const mountWithWidth = (widthClass) => {
      mockField.attributes = { widthClass }
      return shallowMount(MultiSelectDropdownField, {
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
