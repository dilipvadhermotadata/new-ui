import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@constants', () => ({
  default: {
    USER_SURVEY: 'user_survey',
    FEEDBACK: 'feedback',
    SOFTWARE_LICENSE: 'software_license',
    SINGLE_COLUMN: 'single_column',
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    PURCHASE: 'purchase',
    TASK: 'task',
    AI_STUDIO: 'ai_studio',
    ASSET_MOVEMENT: 'asset_movement',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    USER: 'user',
    CURRENT_DATE_VALUE: -919191,
  },
}))

vi.mock('../../../composables/useBaseFieldProperties', () => ({
  useBaseFieldProperties: vi.fn(() => ({
    GenericForm: { template: '<div><slot /></div>', name: 'GenericForm' },
    handleSubmit: vi.fn(),
  })),
}))

vi.mock('@components/data-picker/option-picker/option-picker.vue', () => ({
  default: {
    template: '<div><slot name="header" /></div>',
    name: 'OptionPicker',
    props: ['modelValue', 'exportFileName'],
  },
}))

vi.mock('@components/import-csv/import-csv-container.vue', () => ({
  default: {
    template: '<div><slot name="trigger" :open="() => {}" /></div>',
    name: 'ImportCsvContainer',
  },
}))

vi.mock('@data/form', () => ({
  fieldResolutionTypeOptions: vi.fn(() => [
    { text: 'User Defined', value: 'user_defined' },
    { text: 'System Field', value: 'system_field' },
  ]),
}))

vi.mock('../../field-properties/custom-system-field-mapping-picker.vue', () => ({
  default: { template: '<div />', name: 'CustomSystemFieldMappingPicker' },
}))

import { shallowMount } from '@vue/test-utils'
import { useBaseFieldProperties } from '../../../composables/useBaseFieldProperties'
import MultiSelectDropdownProperties from '../../field-properties/multi-select-dropdown.vue'

const defaultProps = {
  modelValue: {
    type: 'multiselect',
    title: 'Multi Select Field',
    defaultValue: [],
    fieldResolutionType: 'user_defined',
    options: ['Option 1', 'Option 2'],
    attributes: { systemManagedField: false },
  },
  inProgress: false,
  moduleName: 'request',
}

describe('MultiSelectDropdownProperties', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(MultiSelectDropdownProperties, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('additionalParams always returns multiselect_dropdown_field', () => {
    const wrapper = shallowMount(MultiSelectDropdownProperties, { props: defaultProps })
    expect(wrapper.vm.$.setupState.additionalParams).toEqual({
      fieldType: 'multiselect_dropdown_field',
    })
  })

  it('isSystemFieldSupported is true for non-excluded modules', () => {
    const wrapper = shallowMount(MultiSelectDropdownProperties, { props: defaultProps })
    expect(wrapper.vm.$.setupState.isSystemFieldSupported).toBe(true)
  })

  it('isSystemFieldSupported is false for user_survey module', () => {
    const wrapper = shallowMount(MultiSelectDropdownProperties, {
      props: { ...defaultProps, moduleName: 'user_survey' },
    })
    expect(wrapper.vm.$.setupState.isSystemFieldSupported).toBe(false)
  })

  it('isSystemFieldSupported is false for feedback module', () => {
    const wrapper = shallowMount(MultiSelectDropdownProperties, {
      props: { ...defaultProps, moduleName: 'feedback' },
    })
    expect(wrapper.vm.$.setupState.isSystemFieldSupported).toBe(false)
  })

  it('isSystemFieldSupported is false for software_license module', () => {
    const wrapper = shallowMount(MultiSelectDropdownProperties, {
      props: { ...defaultProps, moduleName: 'software_license' },
    })
    expect(wrapper.vm.$.setupState.isSystemFieldSupported).toBe(false)
  })

  it('handleOptionsChange clears defaultValue when not in new options (array)', async () => {
    const wrapper = shallowMount(MultiSelectDropdownProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, defaultValue: ['Option 1', 'Option 3'] },
      },
    })
    await wrapper.vm.$.setupState.handleOptionsChange(['Option 1', 'Option 2'])
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    expect(emitted.defaultValue).toEqual(['Option 1'])
  })

  it('handleOptionsChange sets undefined when scalar defaultValue not in options', async () => {
    const wrapper = shallowMount(MultiSelectDropdownProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, defaultValue: 'Option 3' },
      },
    })
    await wrapper.vm.$.setupState.handleOptionsChange(['Option 1', 'Option 2'])
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    expect(emitted.defaultValue).toBeUndefined()
  })

  it('handleImported merges options without duplicates', async () => {
    const wrapper = shallowMount(MultiSelectDropdownProperties, { props: defaultProps })
    await wrapper.vm.$.setupState.handleImported({ options: ['Option 1', 'Option 3'] })
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    expect(emitted.options).toHaveLength(3)
    expect(emitted.options).toContain('Option 3')
  })

  it('emits cancel event', async () => {
    const wrapper = shallowMount(MultiSelectDropdownProperties, { props: defaultProps })
    await wrapper.vm.$emit('cancel')
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('calls handleSubmit on submit', () => {
    const mockHandleSubmit = vi.fn()
    vi.mocked(useBaseFieldProperties).mockReturnValue({
      GenericForm: { template: '<div />', name: 'GenericForm' },
      handleSubmit: mockHandleSubmit,
    })
    const wrapper = shallowMount(MultiSelectDropdownProperties, { props: defaultProps })
    wrapper.vm.$.setupState.handleSubmit()
    expect(mockHandleSubmit).toHaveBeenCalled()
  })

  // Bug 45954: cloning a Custom-type multiselect dropdown field then switching
  // Type to System Field left the mandatory System Field check a no-op — the
  // "System Field" FlotoFormItem's v-model was bound to fieldResolutionType
  // (always truthy once toggled to 'system_field') instead of
  // fieldReferenceType (the actual picker value), so required|nonzero
  // validated the wrong field and let an empty System Field value through.
  it('binds the System Field FlotoFormItem to fieldReferenceType, not fieldResolutionType', () => {
    const wrapper = shallowMount(MultiSelectDropdownProperties, {
      props: {
        ...defaultProps,
        modelValue: {
          ...defaultProps.modelValue,
          fieldResolutionType: 'system_field',
          fieldReferenceType: undefined,
        },
      },
    })
    // Two FlotoFormItems render at this point: the Type toggle and the System
    // Field picker — find the latter by its label.
    // FlotoFormItem is globally stubbed to a plain div (see src/tests/setup.js)
    // with no declared props, so Vue Test Utils exposes what it was bound to
    // as rendered HTML attributes rather than component props.
    const allItems = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    const systemFieldItem = allItems.find((item) => item.attributes('label') === 'system_field')
    expect(systemFieldItem).toBeTruthy()
    // Old (buggy) code bound this FlotoFormItem's v-model to
    // fieldResolutionType, so its bound value would render as
    // modelvalue="system_field" here — always truthy, making required|nonzero
    // a no-op. The fix binds it to fieldReferenceType, which is genuinely
    // empty until the user picks one, so no modelvalue attribute renders.
    expect(systemFieldItem.attributes('modelvalue')).toBeUndefined()
    expect(systemFieldItem.attributes('modelvalue')).not.toBe('system_field')
  })
})

describe('MultiSelectDropdownProperties export filename (ECM_001)', () => {
  it('names the option export after the field title', () => {
    const wrapper = shallowMount(MultiSelectDropdownProperties, { props: defaultProps })
    const picker = wrapper.findComponent({ name: 'OptionPicker' })

    expect(picker.exists()).toBe(true)
    expect(picker.props('exportFileName')).toBe('Multi Select Field')
  })

  it('leaves the filename undefined when the field is still untitled', () => {
    const wrapper = shallowMount(MultiSelectDropdownProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, title: undefined },
      },
    })

    expect(wrapper.findComponent({ name: 'OptionPicker' }).props('exportFileName')).toBeUndefined()
  })
})
