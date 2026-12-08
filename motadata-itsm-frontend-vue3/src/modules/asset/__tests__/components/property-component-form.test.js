import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({
    ciTypes: { value: [] },
  }),
}))

vi.mock('@/data/recursive', () => ({
  flattenRecursive: vi.fn(() => []),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((...args) => args),
}))

vi.mock('@modules/asset/asset-api', () => ({
  getHardwareAssetTypeApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  searchAssetsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('../../helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    server: 'server',
    desktops: 'desktops',
    laptops: 'laptops',
  },
}))

vi.mock('@components/data-picker/currency-picker.vue', () => ({
  default: { name: 'CurrencyPicker', template: '<div />' },
}))

vi.mock('@components/form-consumer.vue', () => ({
  default: { name: 'FormConsumer', template: '<div />' },
}))

vi.mock('@components/data-picker/product-picker.vue', () => ({
  default: { name: 'ProductPicker', template: '<div />' },
}))

vi.mock('@components/data-picker/vendor-picker.vue', () => ({
  default: { name: 'VendorPicker', template: '<div />' },
}))

vi.mock('@components/data-picker/manufacturer-picker.vue', () => ({
  default: { name: 'ManufacturerPicker', template: '<div />' },
}))

vi.mock('@components/data-picker/software-license-type-picker.vue', () => ({
  default: { name: 'SoftwareLicenseTypePicker', template: '<div />' },
}))

vi.mock('@components/data-picker/bytes-picker.vue', () => ({
  default: { name: 'BytesPicker', template: '<div />' },
}))

vi.mock('@components/data-picker/hertz-picker.vue', () => ({
  default: { name: 'HertzPicker', template: '<div />' },
}))

vi.mock('@components/data-picker/time-picker.vue', () => ({
  default: { name: 'TimePicker', template: '<div />' },
}))

vi.mock('./enum-dropdown-picker.vue', () => ({
  default: { name: 'EnumDropdownPicker', template: '<div />' },
}))

vi.mock('../../components/propery-component-list/enum-dropdown-picker.vue', () => ({
  default: { name: 'EnumDropdownPicker', template: '<div />' },
}))

vi.mock('@components/data-picker/asset-picker-drawer.vue', () => ({
  default: { name: 'AssetPickerDrawer', template: '<div />' },
}))

vi.mock('moment', () => {
  const m = vi.fn(() => ({ valueOf: () => 1000 }))
  return { default: m }
})

import PropertyComponentForm from '../../components/propery-component-list/property-component-form.vue'

const makeFieldDetails = (fields = []) => ({
  fields: [{ paramName: 'name', name: 'Name', inputType: 'text', key: 'name' }, ...fields],
})

describe('PropertyComponentForm', () => {
  const defaultProps = {
    fieldDetails: makeFieldDetails(),
    formData: { name: '' },
    type: 'ram_component',
    moduleName: 'asset_hardware',
  }

  const createWrapper = (props = {}) =>
    shallowMount(PropertyComponentForm, {
      props: { ...defaultProps, ...props },
      global: {
        provide: {
          propertyComponentContext: {
            booleanOptions: [
              { key: true, text: 'Yes' },
              { key: false, text: 'No' },
            ],
          },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(PropertyComponentForm.name).toBe('PropertyComponentForm')
  })

  it('filteredFields excludes viewOnly fields', () => {
    const wrapper = createWrapper({
      fieldDetails: {
        fields: [
          { paramName: 'name', name: 'Name', inputType: 'text', key: 'name' },
          { paramName: 'hidden', name: 'Hidden', inputType: 'text', key: 'hidden', viewOnly: true },
        ],
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.filteredFields).toHaveLength(1)
    expect(state.filteredFields[0].paramName).toBe('name')
  })

  it('filteredFields includes all fields without viewOnly', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.filteredFields).toHaveLength(1)
  })

  it('validationRules returns short_text for text field without rules', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    const rules = state.validationRules({ inputType: 'text' })
    expect(rules.short_text).toBe(true)
  })

  it('validationRules returns numeric and min_value for number field', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    const rules = state.validationRules({ inputType: 'number' })
    expect(rules.numeric).toBe(true)
    expect(rules.min_value).toBe(0)
  })

  it('validationRules merges custom rules', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    const rules = state.validationRules({ inputType: 'text', rules: { required: true } })
    expect(rules.required).toBe(true)
  })

  it('validationRules does not apply short_text for text field with subject rule', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    const rules = state.validationRules({ inputType: 'text', rules: { subject: true } })
    expect(rules.short_text).toBeUndefined()
  })

  it('validationRules returns empty object for non-text non-number', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    const rules = state.validationRules({ inputType: 'dateTime' })
    expect(rules).toEqual({})
  })

  it('accepts disabled prop defaulting to false', () => {
    const wrapper = createWrapper()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('accepts filedSize prop defaulting to 6', () => {
    const wrapper = createWrapper()
    expect(wrapper.props('filedSize')).toBe(6)
  })

  it('renders MRow container', () => {
    const wrapper = createWrapper()
    expect(wrapper.findComponent({ name: 'MRow' }).exists()).toBe(true)
  })

  it('exposes validationRules method', () => {
    const wrapper = createWrapper()
    expect(typeof wrapper.vm.validationRules).toBe('function')
  })

  it('exposes fetchData method', () => {
    const wrapper = createWrapper()
    expect(typeof wrapper.vm.fetchData).toBe('function')
  })
})

describe('PropertyComponentForm - date picker min-date', () => {
  const dateField = (paramName) => ({
    fields: [{ paramName, name: paramName, inputType: 'date', key: paramName }],
  })

  // Local stub that declares minDate so we can read the bound value via props()
  const DatePickerStub = {
    name: 'FlotoDatePicker',
    props: ['minDate', 'modelValue', 'showTime', 'disabled', 'asInput'],
    template: '<div class="stub-date-picker" />',
  }

  const mountWith = ({ type, paramName, formData = {} }) =>
    shallowMount(PropertyComponentForm, {
      props: {
        fieldDetails: dateField(paramName),
        formData,
        type,
        moduleName: 'asset_hardware',
      },
      global: {
        provide: { propertyComponentContext: { booleanOptions: [] } },
        stubs: { FlotoDatePicker: DatePickerStub },
      },
    })

  const minDateOf = (wrapper) =>
    wrapper.findComponent(DatePickerStub).props('minDate')

  it('uses warrantyStartDate as min-date for expiration date in hardware group', () => {
    const wrapper = mountWith({
      type: 'hardware_property_group',
      paramName: 'warrentyExpirationDate',
      formData: { warrantyStartDate: 12345 },
    })
    expect(minDateOf(wrapper)).toBe(12345)
  })

  it('uses undefined min-date for expiration date when warrantyStartDate is empty', () => {
    const wrapper = mountWith({
      type: 'hardware_property_group',
      paramName: 'warrentyExpirationDate',
      formData: {},
    })
    expect(minDateOf(wrapper)).toBeUndefined()
  })

  it('applies same expiration min-date rule for non_it_property_group', () => {
    const wrapper = mountWith({
      type: 'non_it_property_group',
      paramName: 'warrentyExpirationDate',
      formData: { warrantyStartDate: 999 },
    })
    expect(minDateOf(wrapper)).toBe(999)
  })

  it('keeps null min-date for warrantyStartDate field in hardware group', () => {
    const wrapper = mountWith({
      type: 'hardware_property_group',
      paramName: 'warrantyStartDate',
      formData: {},
    })
    expect(minDateOf(wrapper)).toBeNull()
  })

  it('keeps null min-date for component groups (e.g. os_component)', () => {
    const wrapper = mountWith({
      type: 'os_component',
      paramName: 'someDate',
      formData: {},
    })
    expect(minDateOf(wrapper)).toBeNull()
  })

  it('defaults min-date to today for other date fields', () => {
    // moment() mock returns { valueOf: () => 1000 }
    const wrapper = mountWith({
      type: 'ram_component',
      paramName: 'someDate',
      formData: {},
    })
    expect(minDateOf(wrapper)).toBe(1000)
  })
})
