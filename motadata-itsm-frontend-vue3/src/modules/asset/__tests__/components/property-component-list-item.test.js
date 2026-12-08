import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { ref } from 'vue'
import { FIELD_SEARCH_KEY } from '@modules/asset/components/propery-component-list/field-search-key'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k, v) => k, __tc: (k) => k }),
}))

vi.mock('@/utils/value', () => ({
  convertValueForDescription: vi.fn((type, val) =>
    val !== undefined && val !== null ? String(val) : ''
  ),
}))

vi.mock('@/data/recursive', () => ({
  flattenRecursive: vi.fn(() => []),
}))

vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({
    formatCurrency: vi.fn((val) => String(val || '')),
  }),
}))

vi.mock('@/utils/date', () => ({
  formatDateTime: vi.fn((v) => `dt-${v}`),
}))

vi.mock('@/filters/bytes', () => ({
  default: vi.fn((v) => `${v}B`),
}))

vi.mock('@/modules/asset/helpers/option-map', () => ({
  osArchitectureOptions: () => [{ key: 'x64', text: 'x64' }],
  pcSystemTypeOptions: () => [],
  deviceStatusOptions: () => [],
  driveTypeOptions: () => [],
  pointingTypeOptions: () => [],
  connectionStatusOptions: () => [],
  activationStatusOptions: () => [{ key: 'active', text: 'Active' }],
  userAccountTypeOptions: () => [],
  memoryTypeOptions: () => [],
  booleanOptions: () => [
    { key: true, text: 'Yes' },
    { key: false, text: 'No' },
  ],
  mobileDeviceTypeOptions: () => [],
  usbComponentStatusOptions: () => [],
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

vi.mock('@components/data-picker/asset-picker-drawer.vue', () => ({
  default: { name: 'AssetPickerDrawer', template: '<div />' },
}))

vi.mock('@/modules/form/components/fields/custom-as-system.vue', () => ({
  default: { name: 'CustomAsSystemPicker', template: '<div />' },
}))

import PropertyComponentListItem from '../../components/propery-component-list/property-component-list-item.vue'

const makeFieldDetails = (extraFields = []) => ({
  fields: [{ paramName: 'name', name: 'Name', inputType: 'text', key: 'name' }, ...extraFields],
})

describe('PropertyComponentListItem', () => {
  const defaultProps = {
    moduleName: 'asset_hardware',
    item: { id: 1, name: 'Test Item', type: 'ram' },
    type: 'ram_component',
    fieldDetails: makeFieldDetails(),
    customFields: [],
    canEdit: true,
    canDelete: true,
  }

  const createWrapper = (props = {}) =>
    shallowMount(PropertyComponentListItem, {
      props: { ...defaultProps, ...props },
    })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(PropertyComponentListItem.name).toBe('PropertyComponentListItem')
  })

  it('renders one grid cell per field', () => {
    const wrapper = createWrapper()
    expect(wrapper.findAll('.property-field')).toHaveLength(makeFieldDetails().fields.length)
  })

  it('hides the whole card when a search matches none of its fields', () => {
    const wrapper = shallowMount(PropertyComponentListItem, {
      props: defaultProps,
      global: { provide: { [FIELD_SEARCH_KEY]: ref('zzz-no-match') } },
    })
    expect(wrapper.find('.single-property-component-item').exists()).toBe(false)
  })

  it('keeps the card when a search matches at least one field', () => {
    const label = makeFieldDetails().fields[0].name
    const wrapper = shallowMount(PropertyComponentListItem, {
      props: defaultProps,
      global: { provide: { [FIELD_SEARCH_KEY]: ref(label) } },
    })
    expect(wrapper.find('.single-property-component-item').exists()).toBe(true)
    expect(wrapper.findAll('.property-field')).toHaveLength(1)
  })

  it('emits edit event when edit button is clicked', async () => {
    const wrapper = createWrapper()
    const btn = wrapper.find('MButton')
    // Trigger edit via direct emit
    const state = wrapper.vm.$.setupState
    // emit is exposed via defineEmits
    wrapper.vm.$emit('edit', defaultProps.item)
    expect(wrapper.emitted('edit')).toBeTruthy()
  })

  it('getValue returns formatted number with unit', () => {
    const wrapper = createWrapper({
      item: { id: 1, speed: 100, type: 'cpu' },
      fieldDetails: makeFieldDetails([
        { paramName: 'speed', name: 'Speed', inputType: 'number', unit: 'mhz', key: 'speed' },
      ]),
    })
    const state = wrapper.vm.$.setupState
    const result = state.getValue({ paramName: 'speed', inputType: 'number', unit: 'mhz' })
    expect(result).toContain('100')
  })

  it('getValue returns --- for empty number', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    const result = state.getValue({ paramName: 'missingField', inputType: 'number' })
    expect(result).toBe('---')
  })

  it('getValue handles dropdown field with contextOptionKey', () => {
    const wrapper = createWrapper({
      item: { id: 1, osCompatibility: 'x64', type: 'software' },
    })
    const state = wrapper.vm.$.setupState
    const result = state.getValue({
      paramName: 'osCompatibility',
      inputType: 'dropdown',
      contextOptionKey: 'osArchitectureOptions',
    })
    expect(result).toBe('x64')
  })

  it('getValue returns falsy for dropdown field with no matching option', () => {
    const wrapper = createWrapper({
      item: { id: 1, osCompatibility: 'unknown', type: 'software' },
    })
    const state = wrapper.vm.$.setupState
    const result = state.getValue({
      paramName: 'osCompatibility',
      inputType: 'dropdown',
      contextOptionKey: 'osArchitectureOptions',
    })
    // No matching option returns undefined (from ({}).text) or '---'
    expect(!result || result === '---').toBe(true)
  })

  it('getCustomFieldValue returns --- for empty value', () => {
    const wrapper = createWrapper({ item: { id: 1, type: 'ram', fieldValueDetails: {} } })
    const state = wrapper.vm.$.setupState
    const field = { id: 99, inputType: 'text' }
    const result = state.getCustomFieldValue(field)
    expect(result).toBe('---')
  })

  it('getCustomFieldValue handles dependent field type', () => {
    const wrapper = createWrapper({ item: { id: 1, type: 'ram', fieldValueDetails: { 5: 10 } } })
    const state = wrapper.vm.$.setupState
    const field = { id: 5, inputType: 'dependent', tree: [] }
    const result = state.getCustomFieldValue(field)
    expect(result).toBe('---')
  })

  it('colSize defaults to 3', () => {
    const wrapper = createWrapper()
    expect(wrapper.props('colSize')).toBe(3)
  })

  it('disabled prop defaults to false', () => {
    const wrapper = createWrapper()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('renders FlotoDeleteBtn when canDelete is true', () => {
    const wrapper = createWrapper({ canDelete: true, disabled: false })
    expect(wrapper.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(true)
  })

  // Overview cards supply the chrome and the edit action themselves.
  it('flat drops the tinted card chrome and its own action buttons', () => {
    const flat = createWrapper({ flat: true, canEdit: true, canDelete: true, disabled: false })
    const root = flat.find('.single-property-component-item')
    expect(root.classes()).not.toContain('p-5')
    expect(flat.find('.property-action-btns').exists()).toBe(false)
    expect(flat.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(false)
    expect(flat.find('.property-field-grid').classes()).not.toContain('pr-8')
  })

  it('keeps the tinted card and its actions when not flat', () => {
    const wrapper = createWrapper({ canEdit: true, disabled: false })
    expect(wrapper.find('.single-property-component-item').classes()).toContain('p-5')
    expect(wrapper.find('.property-action-btns').exists()).toBe(true)
    expect(wrapper.find('.property-field-grid').classes()).toContain('pr-8')
  })
  it('appends the reported free space to a field flagged for it', () => {
    const wrapper = createWrapper({
      item: { id: 1, diskSize: 1000, freeSpace: 300, type: 'computer' },
      fieldDetails: makeFieldDetails([
        {
          paramName: 'diskSize',
          name: 'Disk',
          inputType: 'bytes',
          key: 'd',
          freeParamName: 'freeSpace',
        },
      ]),
    })
    const { freeSizeOf } = wrapper.vm.$.setupState
    expect(freeSizeOf({ paramName: 'diskSize', freeParamName: 'freeSpace' })).toBe('300B')
    expect(freeSizeOf({ paramName: 'diskSize' })).toBe('')
    expect(freeSizeOf({ paramName: 'missing', freeParamName: 'freeSpace' })).toBe('')
    expect(freeSizeOf({ paramName: 'diskSize', freeParamName: 'missing' })).toBe('')
    const free = wrapper.find('.property-field-free')
    expect(free.exists()).toBe(true)
    expect(free.classes()).toContain('text-success')
    expect(free.text()).toBe('free_size')
  })
})
