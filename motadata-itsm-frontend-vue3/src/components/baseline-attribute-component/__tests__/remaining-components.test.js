import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'gen-id'),
}))

vi.mock('@/utils/arr', () => ({
  searchList: vi.fn((list, query, key) =>
    list.filter((item) => (item[key] || '').toLowerCase().includes(query.toLowerCase()))
  ),
}))

vi.mock('lodash/groupBy', () => ({
  default: (arr, key) => {
    const result = {}
    arr.forEach((item) => {
      const k = item[key] || 'default'
      if (!result[k]) result[k] = []
      result[k].push(item)
    })
    return result
  },
}))

vi.mock('lodash/pick', () => ({
  default: (obj, keys) => {
    const result = {}
    keys.forEach((k) => {
      if (k in obj) result[k] = obj[k]
    })
    return result
  },
}))

vi.mock('@/modules/reports/components/form-components/column-selection-list.vue', () => ({
  default: {
    name: 'ColumnSelectionList',
    props: ['modelValue', 'columns', 'query', 'collapsibleColumnSelection', 'allColumns'],
    emits: ['update:modelValue'],
    template: '<div class="column-selection-list" />',
  },
}))

vi.mock('@/components/multiple-form-item.vue', () => ({
  default: {
    name: 'MultipleFormItem',
    props: ['modelValue', 'asTable', 'canAdd'],
    emits: ['update:modelValue'],
    template:
      '<tbody><slot v-for="(item, index) in modelValue" :key="item?.id || index" :item="item" :remove="() => {}" :update="() => {}" :isLastItem="false" :isFirstItem="false" /></tbody>',
  },
}))

vi.mock('@/components/table/resizable-table.vue', () => ({
  default: {
    name: 'ResizableTable',
    props: ['stickyHeaders', 'useScroll', 'minHeight'],
    emits: ['resize-done'],
    template: '<div class="resizable-table"><slot /></div>',
  },
}))

vi.mock('../attribute-item.vue', () => ({
  default: {
    name: 'AttributeItem',
    props: ['item', 'remove', 'update', 'disabled', 'column'],
    template: '<tr class="attribute-item" />',
  },
}))

vi.mock('../baseline-attribute-field-element.vue', () => ({
  default: {
    name: 'AttributeFieldElement',
    props: ['item', 'column', 'disabled'],
    template: '<div class="attribute-field-element" />',
  },
}))

vi.mock('../attribute-field-map', () => ({
  attributeFields: () => ({
    fields: [
      { key: 'f1', paramName: 'locationId', name: 'Location', inputType: 'location' },
      { key: 'f2', paramName: 'vendorId', name: 'Vendor', inputType: 'vendor' },
      {
        key: 'f3',
        paramName: 'cpuSpeed',
        name: 'CPU Speed',
        inputType: 'number',
        unit: 'ghz',
        rules: { min_value: 0 },
      },
      { key: 'f4', paramName: 'desc', name: 'Description', inputType: 'text' },
    ],
  }),
}))

vi.mock('@/components/data-picker/product-picker.vue', () => ({
  default: { name: 'ProductPicker', template: '<div />' },
}))
vi.mock('@/components/data-picker/vendor-picker.vue', () => ({
  default: { name: 'VendorPicker', template: '<div />' },
}))
vi.mock('@/components/data-picker/manufacturer-picker.vue', () => ({
  default: { name: 'ManufacturerPicker', template: '<div />' },
}))
vi.mock('@/components/data-picker/software-license-type-picker.vue', () => ({
  default: { name: 'SoftwareLicenseTypePicker', template: '<div />' },
}))
vi.mock('@/components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', template: '<div />' },
}))
vi.mock('@/components/data-picker/bytes-picker.vue', () => ({
  default: { name: 'BytesPicker', template: '<div />' },
}))
vi.mock('@/components/data-picker/hertz-picker.vue', () => ({
  default: { name: 'HertzPicker', template: '<div />' },
}))
vi.mock('@/components/data-picker/time-picker.vue', () => ({
  default: { name: 'TimePicker', template: '<div />' },
}))
vi.mock('@/modules/asset/components/propery-component-list/enum-dropdown-picker.vue', () => ({
  default: { name: 'EnumDropdownPicker', template: '<div />' },
}))
vi.mock('@/utils/value', () => ({
  convertValueForDescription: vi.fn((type, value) => (value ? String(value) : '')),
}))

// ----- attribute-field-map.js -----
// We mock it above, so test the mock structure
describe('attribute-field-map (mocked)', () => {
  it('exports attributeFields returning fields array', async () => {
    const mod = await import('../attribute-field-map')
    const result = mod.attributeFields()
    expect(result.fields).toBeDefined()
    expect(Array.isArray(result.fields)).toBe(true)
  })
})

// ----- AddAttributeDrawer -----
import AddAttributeDrawer from '../add-attribute-drawer.vue'

describe('AddAttributeDrawer', () => {
  const availableColumns = [
    { key: 'col1', text: 'Column 1', groupName: 'group1' },
    { key: 'col2', text: 'Column 2', groupName: 'group1' },
    { key: 'col3', text: 'Column 3', groupName: 'group2' },
  ]

  const mountComp = (props = {}) =>
    mount(AddAttributeDrawer, {
      props: { availableColumns, ...props },
      global: {
        stubs: {
          FlotoDrawerForm: {
            template:
              '<div><slot name="trigger" :open="() => {}" /><slot /><slot name="actions" :submit="() => {}" :hide="() => {}" /></div>',
          },
          FlotoContentLoader: { template: '<div><slot /></div>', props: ['loading'] },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('handleSelectAll selects all columns', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleSelectAll(true)
    expect(state.data.columns).toEqual(['col1', 'col2', 'col3'])
  })

  it('handleSelectAll deselects all when false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.data.columns = ['col1', 'col2']
    state.handleSelectAll(false)
    expect(state.data.columns).toEqual([])
  })

  it('onCancel resets data and query', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.data.columns = ['col1']
    state.query = 'test'
    // Mock drawer.hide
    state.drawer = { hide: vi.fn() }
    state.onCancel()
    expect(state.data.columns).toEqual([])
    expect(state.query).toBe('')
  })

  it('onSubmit emits submit with matching columns', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.data.columns = ['col1', 'col3']
    state.drawer = { hide: vi.fn() }
    state.onSubmit()
    const emitted = wrapper.emitted('submit')
    expect(emitted).toHaveLength(1)
    expect(emitted[0][0]).toHaveLength(2)
    expect(emitted[0][0][0].key).toBe('col1')
    expect(emitted[0][0][1].key).toBe('col3')
  })

  it('getDefaultSelection filters by available columns', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.getDefaultSelection(['col2'])
    expect(state.data.columns).toEqual(['col2'])
  })

  it('columnGroups groups by groupName when collapsible', () => {
    const wrapper = mountComp({ collapsibleColumnSelection: true })
    const state = wrapper.vm.$.setupState
    expect(Object.keys(state.columnGroups)).toContain('group1')
    expect(Object.keys(state.columnGroups)).toContain('group2')
  })

  it('columnGroups returns empty when not collapsible', () => {
    const wrapper = mountComp({ collapsibleColumnSelection: false })
    const state = wrapper.vm.$.setupState
    expect(state.columnGroups).toEqual({})
  })
})

// ----- AttributeItem -----
// Note: attribute-item.vue is mocked above for SelectedBaselineAttributeList,
// so we test the real module via importActual
describe('AttributeItem', () => {
  const FlotoDeleteBtn = {
    name: 'FlotoDeleteBtn',
    template: '<button class="delete-btn" @click="$emit(\'confirm\')"><slot /></button>',
    props: ['message'],
    emits: ['confirm'],
  }

  let RealAttributeItem

  beforeEach(async () => {
    const mod = await vi.importActual('../attribute-item.vue')
    RealAttributeItem = mod.default
  })

  const mountComp = (RealComp, props = {}) => {
    return mount(
      {
        template: '<table><tbody><RealAttributeItem v-bind="props" /></tbody></table>',
        components: { RealAttributeItem: RealComp },
        setup() {
          return {
            props: {
              column: { key: 'locationId', text: 'Location', groupName: 'property' },
              item: { key: 'locationId', value: 123 },
              ...props,
            },
          }
        },
      },
      {
        global: {
          provide: {
            propertyComponentContext: {
              booleanOptions: [],
            },
          },
          stubs: {
            FlotoDeleteBtn,
            AttributeFieldElement: { template: '<td class="field-element" />' },
          },
        },
      }
    )
  }

  it('renders without errors', () => {
    const wrapper = mountComp(RealAttributeItem)
    expect(wrapper.exists()).toBe(true)
  })

  it('renders the attribute as a table row with a delete control', () => {
    const wrapper = mountComp(RealAttributeItem)
    expect(wrapper.find('tr').exists()).toBe(true)
    expect(wrapper.find('.delete-btn').exists()).toBe(true)
  })

  it('renders differently for disabled vs enabled', () => {
    const wrapperDisabled = mountComp(RealAttributeItem, { disabled: true })
    const wrapperEnabled = mountComp(RealAttributeItem, { disabled: false })
    // Enabled has the delete button td, disabled does not
    expect(wrapperEnabled.find('.delete-btn').exists()).toBe(true)
    expect(wrapperDisabled.find('.delete-btn').exists()).toBe(false)
  })

  it('calls the remove prop when the delete is confirmed', async () => {
    const remove = vi.fn()
    const wrapper = mountComp(RealAttributeItem, { remove })
    await wrapper.find('.delete-btn').trigger('click')
    expect(remove).toHaveBeenCalledTimes(1)
  })

  it('does not throw when confirmed without a remove prop', async () => {
    const wrapper = mountComp(RealAttributeItem)
    await expect(wrapper.find('.delete-btn').trigger('click')).resolves.not.toThrow()
  })

  it('renders the column text and translated group name', () => {
    const wrapper = mountComp(RealAttributeItem, {
      column: { key: 'locationId', text: 'Location', groupName: 'computer_property_group' },
    })
    expect(wrapper.text()).toContain('Location')
    expect(wrapper.text()).toContain('computer_property_group')
  })
})

// ----- BaselineAttributeFieldElement -----
// The module is vi.mock'ed above so AddAttributeDrawer mounts a stub. Loading
// it with importActual here means these tests exercise the real component
// rather than that stub — without it the whole block asserts against a <div>.
describe('BaselineAttributeFieldElement', () => {
  const propertyComponentContext = {
    booleanOptions: [
      { key: true, text: 'Yes' },
      { key: false, text: 'No' },
    ],
    testOptions: [{ key: 'opt1', text: 'Option 1' }],
  }

  let RealFieldElement

  beforeEach(async () => {
    const mod = await vi.importActual('../baseline-attribute-field-element.vue')
    RealFieldElement = mod.default
  })

  const mountComp = (props = {}) =>
    mount(RealFieldElement, {
      props: {
        column: { key: 'locationId', text: 'Location' },
        item: { key: 'locationId', value: 42 },
        ...props,
      },
      global: {
        provide: {
          propertyComponentContext,
        },
      },
    })

  it('renders without errors', () => {
    expect(mountComp().exists()).toBe(true)
  })

  // The field map is mocked at the top of this file with four fields:
  // locationId (location), vendorId (vendor), cpuSpeed (number+unit), desc (text).
  // Any other key resolves to a field with no inputType.

  it('offers a location picker for a location field', () => {
    const wrapper = mountComp({ disabled: false })
    expect(wrapper.find('.stub-FlotoLocationPicker').exists()).toBe(true)
    expect(wrapper.find('.text-ellipsis').exists()).toBe(false)
  })

  // The disabled arm is a separate v-else that wraps a read-only control in
  // .text-ellipsis instead of rendering an editable one.
  it('shows a location read-only when disabled', () => {
    const wrapper = mountComp({ disabled: true })
    const readOnly = wrapper.find('.text-ellipsis')
    expect(readOnly.exists()).toBe(true)
    expect(readOnly.find('.stub-FlotoLocationPicker').attributes('text-only')).toBeDefined()
  })

  it('offers a plain form item for a text field', () => {
    const wrapper = mountComp({
      column: { key: 'desc', text: 'Description' },
      item: { key: 'desc', value: 'hello' },
      disabled: false,
    })
    const item = wrapper.find('.stub-FlotoFormItem')
    expect(item.exists()).toBe(true)
    expect(item.attributes('placeholder')).toBe('Description')
  })

  it('pairs a number field with its unit', () => {
    const wrapper = mountComp({
      column: { key: 'cpuSpeed', text: 'CPU Speed' },
      item: { key: 'cpuSpeed', value: 3 },
      disabled: false,
    })
    expect(wrapper.find('.input-group-container').exists()).toBe(true)
    expect(wrapper.text()).toContain('ghz')
  })

  it('shows a vendor read-only when disabled', () => {
    const wrapper = mountComp({
      column: { key: 'vendorId', text: 'Vendor' },
      item: { key: 'vendorId', value: 5 },
      disabled: true,
    })
    expect(wrapper.find('.text-ellipsis').exists()).toBe(true)
    expect(wrapper.find('.stub-FlotoFormItem').exists()).toBe(false)
  })

  it('falls back to a plain form item for a key the field map does not know', () => {
    const wrapper = mountComp({
      column: { key: 'unknownField', text: 'Unknown' },
      item: { key: 'unknownField', value: 'something' },
      disabled: false,
    })
    const item = wrapper.find('.stub-FlotoFormItem')
    expect(item.exists()).toBe(true)
    expect(item.attributes('rules')).toBe('required|nonzero')
    expect(wrapper.find('.text-ellipsis').exists()).toBe(false)
  })

  it('prints the raw value read-only for an unknown key', () => {
    const wrapper = mountComp({
      column: { key: 'unknownField', text: 'Unknown' },
      item: { key: 'unknownField', value: 'some text' },
      disabled: true,
    })
    expect(wrapper.find('.text-ellipsis').text()).toBe('some text')
  })

  it('prints a dash read-only when an unknown key has no value', () => {
    const wrapper = mountComp({
      column: { key: 'unknownField', text: 'Unknown' },
      item: { key: 'unknownField', value: undefined },
      disabled: true,
    })
    expect(wrapper.find('.text-ellipsis').text()).toBe('---')
  })
})

// ----- SelectedBaselineAttributeList -----
import SelectedBaselineAttributeList from '../selected-baseline-attribute-list.vue'

describe('SelectedBaselineAttributeList', () => {
  const mountComp = (props = {}) =>
    mount(SelectedBaselineAttributeList, {
      props: {
        availableColumns: [
          { key: 'col1', text: 'Column 1' },
          { key: 'col2', text: 'Column 2' },
        ],
        modelValue: [{ key: 'col1', guid: 'g1' }],
        ...props,
      },
    })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('attributes computed getter returns modelValue', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.attributes).toHaveLength(1)
    expect(state.attributes[0].key).toBe('col1')
  })

  it('attributes computed setter emits update:modelValue', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.attributes = [{ key: 'col2' }]
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([{ key: 'col2' }])
  })

  it('columns include action column when not disabled', () => {
    const wrapper = mountComp({ disabled: false })
    const state = wrapper.vm.$.setupState
    expect(state.columns.some((c) => c.key === 'action')).toBe(true)
  })

  it('columns exclude action column when disabled', () => {
    const wrapper = mountComp({ disabled: true })
    const state = wrapper.vm.$.setupState
    expect(state.columns.some((c) => c.key === 'action')).toBe(false)
  })
})
