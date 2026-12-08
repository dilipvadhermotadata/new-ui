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
    GenericForm: {
      template: '<div><slot /><slot name="additional-content" /></div>',
      name: 'GenericForm',
    },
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
  useOnPortalEnabledModules: ['request', 'service_catalog'],
}))

vi.mock('../../field-properties/custom-system-field-mapping-picker.vue', () => ({
  default: { template: '<div />', name: 'CustomSystemFieldMappingPicker' },
}))

import { shallowMount } from '@vue/test-utils'
import DropdownProperties from '../../field-properties/dropdown.vue'

const defaultProps = {
  modelValue: {
    type: 'dropdown',
    title: 'Dropdown Field',
    defaultValue: null,
    fieldResolutionType: 'user_defined',
    options: ['Option 1', 'Option 2'],
    attributes: { systemManagedField: false },
  },
  inProgress: false,
  moduleName: 'request',
}

describe('DropdownProperties', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(DropdownProperties, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('additionalParams returns dropdown_field for dropdown type', () => {
    const wrapper = shallowMount(DropdownProperties, { props: defaultProps })
    expect(wrapper.vm.$.setupState.additionalParams).toEqual({ fieldType: 'dropdown_field' })
  })

  it('additionalParams returns radio_field for radio type', () => {
    const wrapper = shallowMount(DropdownProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, type: 'radio' },
      },
    })
    expect(wrapper.vm.$.setupState.additionalParams).toEqual({ fieldType: 'radio_field' })
  })

  it('additionalParams returns checkbox_field for checkbox type', () => {
    const wrapper = shallowMount(DropdownProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, type: 'checkbox' },
      },
    })
    expect(wrapper.vm.$.setupState.additionalParams).toEqual({ fieldType: 'checkbox_field' })
  })

  it('isSystemFieldSupported is true for dropdown type in non-excluded module', () => {
    const wrapper = shallowMount(DropdownProperties, { props: defaultProps })
    expect(wrapper.vm.$.setupState.isSystemFieldSupported).toBe(true)
  })

  it('isSystemFieldSupported is false for dropdown type in user_survey module', () => {
    const wrapper = shallowMount(DropdownProperties, {
      props: { ...defaultProps, moduleName: 'user_survey' },
    })
    expect(wrapper.vm.$.setupState.isSystemFieldSupported).toBe(false)
  })

  it('isSystemFieldSupported is false for radio type', () => {
    const wrapper = shallowMount(DropdownProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, type: 'radio' },
      },
    })
    expect(wrapper.vm.$.setupState.isSystemFieldSupported).toBe(false)
  })

  it('handleOptionsChange clears defaultValue when not in new options', async () => {
    const wrapper = shallowMount(DropdownProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, defaultValue: 'Option 3' },
      },
    })
    await wrapper.vm.$.setupState.handleOptionsChange(['Option 1', 'Option 2'])
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    expect(emitted.defaultValue).toBeUndefined()
  })

  it('handleOptionsChange keeps defaultValue when still in options', async () => {
    const wrapper = shallowMount(DropdownProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, defaultValue: 'Option 1' },
      },
    })
    await wrapper.vm.$.setupState.handleOptionsChange(['Option 1', 'Option 2'])
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    expect(emitted.defaultValue).toBe('Option 1')
  })

  it('handleOptionsChange filters array defaultValue', async () => {
    const wrapper = shallowMount(DropdownProperties, {
      props: {
        ...defaultProps,
        modelValue: {
          ...defaultProps.modelValue,
          type: 'checkbox',
          defaultValue: ['Option 1', 'Option 3'],
        },
      },
    })
    await wrapper.vm.$.setupState.handleOptionsChange(['Option 1', 'Option 2'])
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    expect(emitted.defaultValue).toEqual(['Option 1'])
  })

  it('handleImported merges options without duplicates', async () => {
    const wrapper = shallowMount(DropdownProperties, { props: defaultProps })
    await wrapper.vm.$.setupState.handleImported({ options: ['Option 1', 'Option 3'] })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    expect(emitted.options).toEqual(expect.arrayContaining(['Option 1', 'Option 2', 'Option 3']))
    expect(emitted.options).toHaveLength(3)
  })

  it('emits cancel event', async () => {
    const wrapper = shallowMount(DropdownProperties, { props: defaultProps })
    await wrapper.vm.$emit('cancel')
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })
})

describe('DropdownProperties export filename (ECM_001)', () => {
  it('names the option export after the field title', () => {
    const wrapper = shallowMount(DropdownProperties, { props: defaultProps })
    const picker = wrapper.findComponent({ name: 'OptionPicker' })

    expect(picker.exists()).toBe(true)
    expect(picker.props('exportFileName')).toBe('Dropdown Field')
  })

  it('leaves the filename undefined when the field is still untitled', () => {
    const wrapper = shallowMount(DropdownProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, title: undefined },
      },
    })

    expect(wrapper.findComponent({ name: 'OptionPicker' }).props('exportFileName')).toBeUndefined()
  })
})
