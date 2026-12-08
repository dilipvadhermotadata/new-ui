import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

const mockSearchAssetsApi = vi.fn()
const mockGetHardwareAssetTypeApi = vi.fn()
vi.mock('@modules/asset/asset-api', () => ({
  searchAssetsApi: (...args) => mockSearchAssetsApi(...args),
  getHardwareAssetTypeApi: (...args) => mockGetHardwareAssetTypeApi(...args),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((f, op, v) => ({ f, op, v })),
}))

vi.mock('../../../helpers/asset-type', () => ({
  getAssetTypeSystemName: { server: 'server', desktops: 'desktops', laptops: 'laptops' },
}))

vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({
    ciTypes: {
      value: [
        { id: 1, systemName: 'server' },
        { id: 2, systemName: 'desktops' },
        { id: 3, systemName: 'laptops' },
      ],
    },
  }),
}))

vi.mock('@/data/recursive', () => ({
  flattenRecursive: vi.fn((arr) => arr),
}))

vi.mock('moment', () => ({ default: () => ({ valueOf: () => 1700000000000 }) }))

vi.mock('@components/data-picker/currency-picker.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/form-consumer.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/data-picker/product-picker.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/data-picker/vendor-picker.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/data-picker/manufacturer-picker.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@components/data-picker/software-license-type-picker.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@components/data-picker/bytes-picker.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/data-picker/hertz-picker.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/data-picker/time-picker.vue', () => ({ default: { template: '<div />' } }))
vi.mock('../enum-dropdown-picker.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/data-picker/asset-picker-drawer.vue', () => ({
  default: { template: '<div />' },
}))

import PropertyComponentForm from '../property-component-form.vue'

const stubs = {
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MInputGroup: { template: '<div><slot /></div>' },
  MInputNumber: { template: '<input />' },
  MDivider: { template: '<hr />' },
  FlotoFormItem: { template: '<div><slot /></div>' },
  FlotoTagsPicker: { template: '<div />' },
  FlotoDatePicker: { template: '<div />' },
}

describe('PropertyComponentForm', () => {
  const baseProps = {
    fieldDetails: {
      fields: [
        { key: 'a', paramName: 'a', name: 'a', inputType: 'text' },
        { key: 'b', paramName: 'b', name: 'b', inputType: 'textarea' },
        { key: 'c', paramName: 'c', name: 'c', inputType: 'number', unit: 'gb' },
        { key: 'd', paramName: 'd', name: 'd', inputType: 'tags' },
        { key: 'h', paramName: 'h', name: 'h', inputType: 'number', currency: true, precision: 2 },
        { key: 'v', paramName: 'v', name: 'v', inputType: 'viewOnlyOne', viewOnly: true },
      ],
    },
    formData: { a: '', b: '', c: 0, d: [] },
    type: 'computer_property_group',
    moduleName: 'asset',
    customFields: [{ id: 1 }],
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetHardwareAssetTypeApi.mockResolvedValue({ items: [] })
    mockSearchAssetsApi.mockResolvedValue({ items: [] })
  })

  const mount = (props = {}) =>
    shallowMount(PropertyComponentForm, {
      props: { ...baseProps, ...props },
      global: {
        stubs,
        provide: {
          propertyComponentContext: {
            booleanOptions: [{ key: true, text: 'yes' }],
            statusOptions: [],
          },
        },
      },
    })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('filteredFields excludes viewOnly', () => {
    const w = mount()
    expect(w.vm.$.setupState.filteredFields.length).toBe(5)
  })

  it('validationRules for text field returns short_text', () => {
    const w = mount()
    const rules = w.vm.validationRules({ inputType: 'text' })
    expect(rules.short_text).toBe(true)
  })

  it('validationRules for text field with custom subject rules skips short_text', () => {
    const w = mount()
    const rules = w.vm.validationRules({ inputType: 'text', rules: { subject: true } })
    expect(rules.short_text).toBeUndefined()
    expect(rules.subject).toBe(true)
  })

  it('validationRules for number returns numeric and min_value', () => {
    const w = mount()
    const rules = w.vm.validationRules({ inputType: 'number' })
    expect(rules.numeric).toBe(true)
    expect(rules.min_value).toBe(0)
  })

  it('validationRules merges field.rules', () => {
    const w = mount()
    const rules = w.vm.validationRules({ inputType: 'text', rules: { max: 10 } })
    expect(rules.max).toBe(10)
  })

  it('fetchData calls getHardwareAssetTypeApi by default', async () => {
    const w = mount()
    await w.vm.fetchData('asset', { quals: [] }, 10, 0)
    expect(mockGetHardwareAssetTypeApi).toHaveBeenCalled()
  })

  it('fetchData with parentCi field uses searchAssetsApi', async () => {
    const w = mount()
    await w.vm.fetchData('asset', { quals: [] }, 10, 0, { paramName: 'parentCi' })
    expect(mockSearchAssetsApi).toHaveBeenCalled()
  })

  it('flattenCITypes computed returns array', () => {
    const w = mount()
    expect(Array.isArray(w.vm.$.setupState.flattenCITypes)).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// v-model wiring — every field type binds v-model="formData[field.paramName]"
// to a different control. formData is a prop object, so the binding mutates it
// in place. Named stubs are required because the module mocks above are
// anonymous.
// ---------------------------------------------------------------------------
describe('PropertyComponentForm — per-field-type v-model bindings', () => {
  const slotStub = (name) => ({ name, template: `<div class="stub-${name}"><slot /></div>` })
  const leafStub = (name) => ({ name, template: `<div class="stub-${name}" />` })

  const modelStubs = {
    MRow: slotStub('MRow'),
    MCol: slotStub('MCol'),
    MInputGroup: slotStub('MInputGroup'),
    MDivider: leafStub('MDivider'),
    FlotoFormItem: slotStub('FlotoFormItem'),
    MInputNumber: leafStub('MInputNumber'),
    FlotoTagsPicker: leafStub('FlotoTagsPicker'),
    FlotoDatePicker: leafStub('FlotoDatePicker'),
    CurrencyPicker: leafStub('CurrencyPicker'),
    FormConsumer: leafStub('FormConsumer'),
    ProductPicker: leafStub('ProductPicker'),
    VendorPicker: leafStub('VendorPicker'),
    ManufacturerPicker: leafStub('ManufacturerPicker'),
    SoftwareLicenseTypePicker: leafStub('SoftwareLicenseTypePicker'),
    BytesPicker: leafStub('BytesPicker'),
    HertzPicker: leafStub('HertzPicker'),
    TimePicker: leafStub('TimePicker'),
    EnumDropdownPicker: leafStub('EnumDropdownPicker'),
    AssetPickerDrawer: leafStub('AssetPickerDrawer'),
  }

  const mountField = (field, formData, extra = {}) =>
    shallowMount(PropertyComponentForm, {
      props: {
        fieldDetails: { fields: [field] },
        formData,
        type: 'computer_property_group',
        moduleName: 'asset',
        customFields: [],
        ...extra,
      },
      global: {
        stubs: modelStubs,
        provide: {
          propertyComponentContext: {
            booleanOptions: [{ key: true, text: 'yes' }],
            statusOptions: [{ key: 'ok', text: 'ok' }],
          },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetHardwareAssetTypeApi.mockResolvedValue({ items: [] })
    mockSearchAssetsApi.mockResolvedValue({ items: [] })
  })

  // [inputType, extra field props, stub name, emitted value]
  const cases = [
    ['text', {}, 'FlotoFormItem', 'hello'],
    ['textarea', {}, 'FlotoFormItem', 'long text'],
    ['hardwareAssetPicker', {}, 'AssetPickerDrawer', 12],
    ['ciPicker', {}, 'AssetPickerDrawer', 34],
    ['number', {}, 'MInputNumber', 16],
    ['number', { unit: 'gb' }, 'MInputNumber', 32],
    ['timePicker', {}, 'TimePicker', 90],
    ['bytes', {}, 'BytesPicker', 1024],
    ['hertz', {}, 'HertzPicker', 2400],
    ['boolean', {}, 'EnumDropdownPicker', true],
    ['dropdown', { contextOptionKey: 'statusOptions' }, 'EnumDropdownPicker', 'ok'],
    ['tags', {}, 'FlotoTagsPicker', ['t1', 't2']],
    ['date', {}, 'FlotoDatePicker', 1700000000000],
    ['dateTime', {}, 'FlotoDatePicker', 1700000000001],
    ['product', {}, 'ProductPicker', 5],
    ['vendor', {}, 'VendorPicker', 6],
    ['manufacturer', {}, 'ManufacturerPicker', 7],
    ['softwareLicenseType', {}, 'SoftwareLicenseTypePicker', 8],
  ]

  cases.forEach(([inputType, fieldExtra, stubName, value]) => {
    const label = Object.keys(fieldExtra).length
      ? `${inputType} (${Object.keys(fieldExtra).join(',')})`
      : inputType

    it(`renders ${stubName} for the ${label} field type`, () => {
      const formData = {}
      const w = mountField(
        { key: 'f', paramName: 'f', name: 'f', inputType, ...fieldExtra },
        formData
      )
      expect(w.findComponent({ name: stubName }).exists()).toBe(true)
    })

    it(`writes formData.f when the ${label} control emits update:modelValue`, async () => {
      const formData = {}
      const w = mountField(
        { key: 'f', paramName: 'f', name: 'f', inputType, ...fieldExtra },
        formData
      )
      await w.findComponent({ name: stubName }).vm.$emit('update:modelValue', value)
      expect(formData.f).toEqual(value)
    })
  })

  it('binds the currency picker to formData.currencyId for a currency number field', async () => {
    const formData = {}
    const w = mountField(
      { key: 'f', paramName: 'f', name: 'f', inputType: 'number', currency: true, precision: 2 },
      formData
    )
    const picker = w.findComponent({ name: 'CurrencyPicker' })
    expect(picker.exists()).toBe(true)
    await picker.vm.$emit('update:modelValue', 3)
    expect(formData.currencyId).toBe(3)
    await w.findComponent({ name: 'MInputNumber' }).vm.$emit('update:modelValue', 99.5)
    expect(formData.f).toBe(99.5)
  })

  it('binds FormConsumer to formData.fieldValueDetails when custom fields exist', async () => {
    const formData = { fieldValueDetails: {} }
    const w = mountField({ key: 'f', paramName: 'f', name: 'f', inputType: 'text' }, formData, {
      customFields: [{ id: 1, inputType: 'text' }],
    })
    const consumer = w.findComponent({ name: 'FormConsumer' })
    expect(consumer.exists()).toBe(true)
    await consumer.vm.$emit('update:modelValue', { 1: 'custom' })
    expect(formData.fieldValueDetails).toEqual({ 1: 'custom' })
  })

  it('omits FormConsumer when there are no custom fields', () => {
    const w = mountField({ key: 'f', paramName: 'f', name: 'f', inputType: 'text' }, {})
    expect(w.findComponent({ name: 'FormConsumer' }).exists()).toBe(false)
  })

  it('keeps each field bound to its own paramName', async () => {
    const formData = {}
    const w = shallowMount(PropertyComponentForm, {
      props: {
        fieldDetails: {
          fields: [
            { key: 'a', paramName: 'alpha', name: 'alpha', inputType: 'text' },
            { key: 'b', paramName: 'beta', name: 'beta', inputType: 'bytes' },
          ],
        },
        formData,
        type: 'computer_property_group',
        moduleName: 'asset',
        customFields: [],
      },
      global: {
        stubs: modelStubs,
        provide: { propertyComponentContext: { booleanOptions: [] } },
      },
    })
    await w.findComponent({ name: 'FlotoFormItem' }).vm.$emit('update:modelValue', 'A')
    await w.findComponent({ name: 'BytesPicker' }).vm.$emit('update:modelValue', 2048)
    expect(formData).toEqual({ alpha: 'A', beta: 2048 })
  })
})
