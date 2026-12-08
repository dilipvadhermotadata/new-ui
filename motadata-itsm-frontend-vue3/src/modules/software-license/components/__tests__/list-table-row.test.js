/**
 * Test type: Component
 * Covers: components/list-table-row.vue — column rendering branches, click events
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia, defineStore } from 'pinia'
import {
  bindingStub,
  bindingStubComponent,
  expectBound,
} from '@tests/helpers/binding-stub'

vi.mock('@/state/modulesStore', () => {
  const useModulesStore = defineStore('modules', {
    actions: {
      getModuleRoute: vi.fn(() => ({ name: 'software-license.view', params: { id: 1 } })),
    },
  })
  return { useModulesStore }
})

vi.mock('@components/resource/resource-list-title.vue', () =>
  bindingStub('ResourceListTitle', ['name', 'externalLink', 'internalLink', 'link'])
)

vi.mock('@/components/data-picker/software-license-type-picker.vue', () =>
  bindingStub('SoftwareLicenseTypePicker', ['modelValue', 'disabled'])
)

vi.mock('@/components/table/list-table-custom-field-value.vue', () =>
  bindingStub('ListTableCustomFieldValue', ['moduleName', 'column', 'item'])
)

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((val) => (val ? `formatted_${val}` : '---')),
}))

import TableListRow from '../list-table-row.vue'

describe('TableListRow (list-table-row.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const baseItem = {
    id: 1,
    name: 'LIC-001',
    displayName: 'License 1',
    productId: 50,
    licenceTypeId: 7,
    expiryDate: 1700000000000,
    purchaseCount: 10,
    allocationCount: 4,
    totalInstallation: 2,
    archived: false,
  }

  const defaultProps = {
    index: 0,
    columnWidths: [100, 200],
    moduleName: 'software_license',
    item: baseItem,
    selectedItemIds: [],
    onRowClick: vi.fn(),
    update: vi.fn(),
    columns: [{ key: 'name' }],
    productList: [{ id: 50, name: 'P', displayName: 'Office' }],
  }

  function createWrapper(props = {}) {
    return shallowMount(TableListRow, { props: { ...defaultProps, ...props } })
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('renders a tr element', () => {
    expect(createWrapper().find('tr').exists()).toBe(true)
  })

  it('applies active-item class when item is selected', () => {
    const wrapper = createWrapper({ selectedItemIds: [1] })
    expect(wrapper.find('tr').classes()).toContain('active-item')
  })

  it('applies active-item class when item is the active item', () => {
    const wrapper = createWrapper({ activeItem: { id: 1 } })
    expect(wrapper.find('tr').classes()).toContain('active-item')
  })

  it('calls onRowClick when row is clicked', async () => {
    const onRowClick = vi.fn()
    const wrapper = createWrapper({ onRowClick })
    await wrapper.find('tr').trigger('click')
    expect(onRowClick).toHaveBeenCalledWith(baseItem)
  })

  it('renders displayName column value', () => {
    const wrapper = createWrapper({ columns: [{ key: 'displayName' }] })
    expect(wrapper.text()).toContain('License 1')
  })

  it('renders product name with display name combined', () => {
    const wrapper = createWrapper({ columns: [{ key: 'productId' }] })
    expect(wrapper.text()).toContain('P Office')
  })

  it('renders --- when productId not in productList', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'productId' }],
      item: { ...baseItem, productId: 999 },
    })
    expect(wrapper.text()).toContain('---')
  })

  it('renders --- when item has no productId', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'productId' }],
      item: { ...baseItem, productId: null },
    })
    expect(wrapper.text()).toContain('---')
  })

  it('renders licenceTypeId column with SoftwareLicenseTypePicker', () => {
    const wrapper = createWrapper({ columns: [{ key: 'licenceTypeId' }] })
    expect(wrapper.findComponent({ name: 'SoftwareLicenseTypePicker' }).exists()).toBe(true)
  })

  it('renders formatted expiryDate', () => {
    const wrapper = createWrapper({ columns: [{ key: 'expiryDate' }] })
    expect(wrapper.text()).toContain('formatted_')
  })

  it('renders --- when expiryDate is empty', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'expiryDate' }],
      item: { ...baseItem, expiryDate: null },
    })
    expect(wrapper.text()).toContain('---')
  })

  it('renders 0 (number) for purchaseCount when value is 0', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'purchaseCount' }],
      item: { ...baseItem, purchaseCount: 0 },
    })
    expect(wrapper.text()).toContain('0')
  })

  it('renders --- for purchaseCount when value is null', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'purchaseCount' }],
      item: { ...baseItem, purchaseCount: null },
    })
    expect(wrapper.text()).toContain('---')
  })

  it('renders allocationCount value', () => {
    const wrapper = createWrapper({ columns: [{ key: 'allocationCount' }] })
    expect(wrapper.text()).toContain('4')
  })

  it('renders 0 for allocationCount when value is 0', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'allocationCount' }],
      item: { ...baseItem, allocationCount: 0 },
    })
    expect(wrapper.text()).toContain('0')
  })

  it('renders totalInstallation value', () => {
    const wrapper = createWrapper({ columns: [{ key: 'totalInstallation' }] })
    expect(wrapper.text()).toContain('2')
  })

  it('renders custom field column for numeric key', () => {
    const wrapper = createWrapper({
      columns: [{ key: '999' }],
    })
    expect(wrapper.findComponent({ name: 'ListTableCustomFieldValue' }).exists()).toBe(true)
  })

  it('renders fallback for unknown column key', () => {
    const wrapper = createWrapper({ columns: [{ key: 'unknown' }] })
    expect(wrapper.text()).toContain('Column Slot Missing!')
  })

  describe('template binding keys', () => {
    function createBoundWrapper(columns) {
      return mount(TableListRow, {
        props: { ...defaultProps, columns },
      })
    }

    it('binds item.name to ResourceListTitle', () => {
      const wrapper = createBoundWrapper([{ key: 'name' }])
      expectBound(wrapper, 'ResourceListTitle', 'name', baseItem.name)
    })

    it('binds item.licenceTypeId to SoftwareLicenseTypePicker.modelValue', () => {
      const wrapper = createBoundWrapper([{ key: 'licenceTypeId' }])
      expectBound(wrapper, 'SoftwareLicenseTypePicker', 'modelValue', baseItem.licenceTypeId)
    })
  })
})
