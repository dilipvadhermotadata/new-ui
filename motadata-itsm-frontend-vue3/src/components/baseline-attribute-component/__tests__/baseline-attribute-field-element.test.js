import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

// Lives in its own file because remaining-components.test.js mocks
// '../baseline-attribute-field-element.vue' module-wide, so the component
// imported there is the stub, not this component.

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/utils/popup', () => ({ popupAtBody: () => document.body }))

vi.mock('@/utils/value', () => ({
  convertValueForDescription: vi.fn((inputType, value) =>
    value === undefined || value === null || value === '' ? '' : `fmt:${inputType}:${value}`
  ),
}))

vi.mock('../attribute-field-map', () => ({
  attributeFields: () => ({
    fields: [
      { key: 'k-text', paramName: 'osName', inputType: 'text' },
      { key: 'k-textarea', paramName: 'notes', inputType: 'textarea' },
      { key: 'k-num', paramName: 'cores', inputType: 'number' },
      { key: 'k-num-unit', paramName: 'ramSize', inputType: 'number', unit: 'gb', precision: 2 },
      { key: 'k-num-rules', paramName: 'ports', inputType: 'number', rules: { max_value: 10 } },
      { key: 'k-time', paramName: 'uptime', inputType: 'timePicker' },
      { key: 'k-bytes', paramName: 'diskSize', inputType: 'bytes' },
      { key: 'k-hertz', paramName: 'speed', inputType: 'hertz' },
      { key: 'k-bool', paramName: 'isVirtual', inputType: 'boolean' },
      {
        key: 'k-bool-ctx',
        paramName: 'isManaged',
        inputType: 'boolean',
        contextOptionKey: 'managedOptions',
      },
      {
        key: 'k-drop',
        paramName: 'osType',
        inputType: 'dropdown',
        contextOptionKey: 'osTypeOptions',
      },
      { key: 'k-drop-noctx', paramName: 'arch', inputType: 'dropdown' },
      { key: 'k-tags', paramName: 'labels', inputType: 'tags' },
      { key: 'k-date', paramName: 'purchasedOn', inputType: 'date' },
      { key: 'k-datetime', paramName: 'scannedAt', inputType: 'dateTime' },
      { key: 'k-loc', paramName: 'locationId', inputType: 'location' },
      { key: 'k-dept', paramName: 'assignedDepartmentId', inputType: 'department' },
      { key: 'k-company', paramName: 'companyId', inputType: 'company' },
      { key: 'k-product', paramName: 'productId', inputType: 'product' },
      { key: 'k-vendor', paramName: 'vendorId', inputType: 'vendor' },
      { key: 'k-mfr', paramName: 'manufacturerId', inputType: 'manufacturer' },
      { key: 'k-lic', paramName: 'licenseTypeId', inputType: 'softwareLicenseType' },
    ],
  }),
}))

const pickerStub = vi.hoisted(() => (name) => ({
  default: {
    name,
    props: ['modelValue', 'unit', 'disabled', 'options', 'textOnly', 'asInput', 'placeholder'],
    emits: ['update:modelValue'],
    template: `<div class="${name}" />`,
  },
}))

vi.mock('@/components/data-picker/product-picker.vue', () => pickerStub('ProductPicker'))
vi.mock('@/components/data-picker/vendor-picker.vue', () => pickerStub('VendorPicker'))
vi.mock('@/components/data-picker/manufacturer-picker.vue', () => pickerStub('ManufacturerPicker'))
vi.mock('@/components/data-picker/software-license-type-picker.vue', () =>
  pickerStub('SoftwareLicenseTypePicker')
)
vi.mock('@/components/data-picker/company-picker.vue', () => pickerStub('CompanyPicker'))
vi.mock('@/components/data-picker/bytes-picker.vue', () => pickerStub('BytesPicker'))
vi.mock('@/components/data-picker/hertz-picker.vue', () => pickerStub('HertzPicker'))
vi.mock('@/components/data-picker/time-picker.vue', () => pickerStub('TimePicker'))
vi.mock('@/modules/asset/components/propery-component-list/enum-dropdown-picker.vue', () =>
  pickerStub('EnumDropdownPicker')
)

import FieldElement from '../baseline-attribute-field-element.vue'
import { convertValueForDescription } from '@/utils/value'

const propertyComponentContext = {
  booleanOptions: [
    { key: true, text: 'Yes' },
    { key: false, text: 'No' },
  ],
  managedOptions: [{ key: true, text: 'Managed' }],
  osTypeOptions: [
    { key: 'win', text: 'Windows' },
    { key: 'lin', text: 'Linux' },
  ],
}

// Declares the props the component binds so tests can read them; the global
// FlotoFormItem stub declares none, which would flatten `rules` to an attr.
const FlotoFormItem = {
  name: 'FlotoFormItem',
  props: ['modelValue', 'vid', 'rules', 'validationLabel', 'placeholder', 'type', 'disabled'],
  emits: ['update:modelValue'],
  template: '<div class="form-item"><slot /></div>',
}

const mountComp = (item, column = { text: 'Label' }, disabled = false) =>
  mount(FieldElement, {
    props: { item, column, disabled },
    global: {
      provide: { propertyComponentContext },
      stubs: { FlotoFormItem },
    },
  })

const formItems = (wrapper) => wrapper.findAllComponents(FlotoFormItem)
const rootRules = (wrapper) => formItems(wrapper)[0].props('rules')

describe('BaselineAttributeFieldElement — field resolution', () => {
  it('resolves the field definition by item.key', () => {
    const wrapper = mountComp({ key: 'diskSize', value: 100 })
    expect(wrapper.findComponent({ name: 'BytesPicker' }).exists()).toBe(true)
  })

  it('overrides the mapped field name with the column text', () => {
    const wrapper = mountComp({ key: 'osName', value: 'Ubuntu' }, { text: 'Operating System' })
    expect(formItems(wrapper)[0].props('validationLabel')).toBe('Operating System')
  })

  it('renders without crashing when item.key matches no known field', () => {
    const wrapper = mountComp({ key: 'unknownParam', value: 1 })
    expect(wrapper.exists()).toBe(true)
    // falls through to the generic branch, not the text/textarea ones
    expect(formItems(wrapper)[0].props('type')).toBeUndefined()
  })

  it('tolerates a null column', () => {
    const wrapper = mountComp({ key: 'osName', value: 'x' }, null)
    expect(formItems(wrapper)[0].props('validationLabel')).toBeUndefined()
  })
})

describe('BaselineAttributeFieldElement — validationRules', () => {
  it('always requires a value', () => {
    expect(rootRules(mountComp({ key: 'osName', value: 'x' }))).toMatchObject({ required: true })
  })

  it('adds short_text for text fields', () => {
    expect(rootRules(mountComp({ key: 'osName', value: 'x' }))).toEqual({
      required: true,
      short_text: true,
    })
  })

  it('adds numeric and a zero floor for number fields', () => {
    const wrapper = mountComp({ key: 'cores', value: 4 })
    // the nested number FlotoFormItem carries the computed rules
    const rules = formItems(wrapper).at(-1).props('rules')
    expect(rules).toEqual({ required: true, numeric: true, min_value: 0 })
  })

  it('lets a field-level rule override the derived default', () => {
    const wrapper = mountComp({ key: 'ports', value: 4 })
    expect(formItems(wrapper).at(-1).props('rules')).toEqual({
      required: true,
      numeric: true,
      min_value: 0,
      max_value: 10,
    })
  })

  it('does not add type-specific rules for picker fields', () => {
    // the generic branch hard-codes required|nonzero on the outer item
    expect(rootRules(mountComp({ key: 'locationId', value: 5 }))).toBe('required|nonzero')
  })
})

describe('BaselineAttributeFieldElement — editable rendering', () => {
  it('renders a plain input for text fields', () => {
    const wrapper = mountComp({ key: 'osName', value: 'Ubuntu' })
    expect(formItems(wrapper)).toHaveLength(1)
    expect(formItems(wrapper)[0].props('type')).toBeUndefined()
    expect(formItems(wrapper)[0].props('placeholder')).toBe('Label')
  })

  it('renders a textarea with the description rule for textarea fields', () => {
    const wrapper = mountComp({ key: 'notes', value: 'hello' })
    expect(formItems(wrapper)[0].props('type')).toBe('textarea')
    expect(formItems(wrapper)[0].props('rules')).toBe('description')
  })

  it('renders a bare number input when the field has no unit', () => {
    const wrapper = mountComp({ key: 'cores', value: 4 })
    expect(wrapper.findComponent({ name: 'MInputGroup' }).exists()).toBe(false)
    expect(formItems(wrapper).at(-1).props('type')).toBe('number')
  })

  it('renders an input group with the unit suffix when the field has a unit', () => {
    const wrapper = mountComp({ key: 'ramSize', value: 16 })
    expect(wrapper.findComponent({ name: 'MInputGroup' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'MInputNumber' }).exists()).toBe(true)
    expect(wrapper.text()).toContain('gb')
  })

  it.each([
    ['uptime', 'TimePicker', 'minutes'],
    ['diskSize', 'BytesPicker', 'gb'],
    ['speed', 'HertzPicker', 'ghz'],
  ])('defaults the unit for %s', (key, name, expectedUnit) => {
    const wrapper = mountComp({ key, value: 1 })
    expect(wrapper.findComponent({ name }).props('unit')).toBe(expectedUnit)
  })

  it('feeds boolean fields the shared boolean options', () => {
    const wrapper = mountComp({ key: 'isVirtual', value: true })
    expect(wrapper.findComponent({ name: 'EnumDropdownPicker' }).props('options')).toBe(
      propertyComponentContext.booleanOptions
    )
  })

  it('prefers a boolean field own contextOptionKey over the shared options', () => {
    const wrapper = mountComp({ key: 'isManaged', value: true })
    expect(wrapper.findComponent({ name: 'EnumDropdownPicker' }).props('options')).toBe(
      propertyComponentContext.managedOptions
    )
  })

  it('feeds dropdown fields the options named by contextOptionKey', () => {
    const wrapper = mountComp({ key: 'osType', value: 'win' })
    expect(wrapper.findComponent({ name: 'EnumDropdownPicker' }).props('options')).toBe(
      propertyComponentContext.osTypeOptions
    )
  })

  it.each([
    ['labels', 'FlotoTagsPicker'],
    ['purchasedOn', 'FlotoDatePicker'],
    ['scannedAt', 'FlotoDatePicker'],
    ['locationId', 'FlotoLocationPicker'],
    ['assignedDepartmentId', 'FlotoDepartmentPicker'],
    ['companyId', 'CompanyPicker'],
    ['productId', 'ProductPicker'],
    ['vendorId', 'VendorPicker'],
    ['manufacturerId', 'ManufacturerPicker'],
    ['licenseTypeId', 'SoftwareLicenseTypePicker'],
  ])('renders %s with %s', (key, name) => {
    expect(mountComp({ key, value: 1 }).findComponent({ name }).exists()).toBe(true)
  })

  it('shows the time portion only for dateTime, not date', () => {
    const showTime = (key) =>
      mountComp({ key, value: 1 })
        .findComponent({ name: 'FlotoDatePicker' })
        .attributes('show-time')
    expect(showTime('scannedAt')).toBe('true')
    expect(showTime('purchasedOn')).toBe('false')
  })
})

describe('BaselineAttributeFieldElement — v-model write-back', () => {
  it.each([
    ['uptime', 'TimePicker', 90],
    ['diskSize', 'BytesPicker', 512],
    ['speed', 'HertzPicker', 3.4],
    ['isVirtual', 'EnumDropdownPicker', false],
    ['companyId', 'CompanyPicker', 11],
    ['productId', 'ProductPicker', 12],
    ['vendorId', 'VendorPicker', 13],
    ['manufacturerId', 'ManufacturerPicker', 14],
    ['licenseTypeId', 'SoftwareLicenseTypePicker', 15],
  ])('writes the %s picker selection back onto item.value', async (key, name, next) => {
    const item = { key, value: null }
    const wrapper = mountComp(item)
    await wrapper.findComponent({ name }).vm.$emit('update:modelValue', next)
    expect(item.value).toBe(next)
  })

  it('writes the number input value back onto item.value', async () => {
    const item = { key: 'ramSize', value: 8 }
    const wrapper = mountComp(item)
    await wrapper.findComponent({ name: 'MInputNumber' }).vm.$emit('update:modelValue', 32)
    expect(item.value).toBe(32)
  })

  it.each([
    ['labels', 'FlotoTagsPicker', ['a', 'b']],
    ['purchasedOn', 'FlotoDatePicker', 1700000000000],
    ['locationId', 'FlotoLocationPicker', 21],
    ['assignedDepartmentId', 'FlotoDepartmentPicker', 22],
    ['osType', 'EnumDropdownPicker', 'lin'],
  ])('writes the %s selection back onto item.value', async (key, name, next) => {
    const item = { key, value: null }
    const wrapper = mountComp(item)
    await wrapper.findComponent({ name }).vm.$emit('update:modelValue', next)
    expect(item.value).toEqual(next)
  })

  it('writes the textarea value back onto item.value', async () => {
    const item = { key: 'notes', value: 'old' }
    const wrapper = mountComp(item)
    await formItems(wrapper)[0].vm.$emit('update:modelValue', 'new')
    expect(item.value).toBe('new')
  })

  it('writes the bare number input value back onto item.value', async () => {
    const item = { key: 'cores', value: 4 }
    const wrapper = mountComp(item)
    await formItems(wrapper).at(-1).vm.$emit('update:modelValue', 8)
    expect(item.value).toBe(8)
  })

  it('writes the text field value back onto item.value', async () => {
    const item = { key: 'osName', value: 'Ubuntu' }
    const wrapper = mountComp(item)
    await formItems(wrapper)[0].vm.$emit('update:modelValue', 'Debian')
    expect(item.value).toBe('Debian')
  })
})

describe('BaselineAttributeFieldElement — read-only rendering', () => {
  const readOnly = (item, column) => mountComp(item, column ?? { text: 'Label' }, true)

  it('renders no form items when disabled', () => {
    expect(formItems(readOnly({ key: 'osName', value: 'Ubuntu' }))).toHaveLength(0)
  })

  it.each([
    ['locationId', 'FlotoLocationPicker'],
    ['assignedDepartmentId', 'FlotoDepartmentPicker'],
    ['companyId', 'CompanyPicker'],
    ['productId', 'ProductPicker'],
    ['vendorId', 'VendorPicker'],
    ['manufacturerId', 'ManufacturerPicker'],
    ['licenseTypeId', 'SoftwareLicenseTypePicker'],
  ])('renders %s read-only through %s', (key, name) => {
    const picker = readOnly({ key, value: 7 }).findComponent({ name })
    expect(picker.exists()).toBe(true)
    // Floto* pickers come from the global prop-less stubs, so their bindings
    // land in attrs rather than props.
    expect(picker.props('placeholder') ?? picker.attributes('placeholder')).toBe('---')
  })

  it('renders a number with its unit', () => {
    expect(readOnly({ key: 'ramSize', value: 16 }).text()).toContain('16 gb')
  })

  it('renders a number without a unit when the field has none', () => {
    expect(readOnly({ key: 'cores', value: 4 }).text()).toContain('4')
  })

  it('renders --- for a zero number rather than "0"', () => {
    // getValue treats 0 as empty; documents current behaviour so a future
    // change to it is deliberate.
    expect(readOnly({ key: 'cores', value: 0 }).text()).toContain('---')
  })

  it('renders --- for an unset number', () => {
    expect(readOnly({ key: 'cores', value: undefined }).text()).toContain('---')
  })

  it('renders the matching option text for a dropdown', () => {
    expect(readOnly({ key: 'osType', value: 'win' }).text()).toContain('Windows')
  })

  it('renders undefined text when a dropdown value matches no option', () => {
    expect(readOnly({ key: 'osType', value: 'bsd' }).text()).not.toContain('Windows')
  })

  it('renders --- for a dropdown with no value', () => {
    expect(readOnly({ key: 'osType', value: null }).text()).toContain('---')
  })

  it('renders --- for a dropdown field with no contextOptionKey', () => {
    expect(readOnly({ key: 'arch', value: 'x86' }).text()).toContain('---')
  })

  it('formats other types through convertValueForDescription', () => {
    const wrapper = readOnly({ key: 'purchasedOn', value: 1700000000000 })
    expect(convertValueForDescription).toHaveBeenCalledWith(
      'date',
      1700000000000,
      expect.objectContaining({ inputType: 'date' })
    )
    expect(wrapper.text()).toContain('fmt:date:1700000000000')
  })

  it('falls back to --- when the formatter returns nothing', () => {
    expect(readOnly({ key: 'purchasedOn', value: '' }).text()).toContain('---')
  })
})
