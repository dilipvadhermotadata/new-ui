import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia } from 'pinia'

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {} }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

const mockGetModuleRoute = vi.hoisted(() => vi.fn(() => '/contracts/view/1'))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: mockGetModuleRoute,
  }),
}))

const mockFormatCurrency = vi.hoisted(() => vi.fn(() => '$100'))
vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({
    formatCurrency: mockFormatCurrency,
  }),
}))

const mockDatetime = vi.hoisted(() => vi.fn(() => 'formatted-date'))
vi.mock('@/filters/datetime', () => ({
  default: mockDatetime,
}))

vi.mock('@components/data-picker/contract-type-picker.vue', () => ({
  default: {
    name: 'ContractTypePicker',
    template: '<div class="contract-type-picker-stub" />',
    props: ['modelValue', 'disabled', 'asInput', 'size'],
  },
}))

vi.mock('@components/data-picker/contract-status-picker.vue', () => ({
  default: {
    name: 'ContractStatusPicker',
    template: '<div class="contract-status-picker-stub" />',
    props: ['modelValue', 'disabled'],
  },
}))

vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: {
    name: 'ResourceListTitle',
    template: '<div class="resource-list-title-stub" />',
    props: ['name', 'externalLink', 'internalLink', 'link'],
  },
}))

vi.mock('@components/table/list-table-custom-field-value.vue', () => ({
  default: {
    name: 'ListTableCustomFieldValue',
    template: '<div class="list-table-custom-field-value-stub" />',
    props: ['moduleName', 'column', 'item'],
  },
}))

import ListTableRow from '../../components/list-table-row.vue'

describe('ListTableRow', () => {
  const defaultItem = {
    id: 1,
    name: 'CON-001',
    displayName: 'Test Contract',
    contractTypeId: 10,
    contractStatus: 'active',
    departmentId: 5,
    contractNumber: 'CN-100',
    activationStartTime: 1700000000000,
    activationEndTime: 1700100000000,
    renewalDate: 1700200000000,
    technicianId: 3,
    maintainceCost: 100,
    currencyId: 1,
    vendorId: 20,
    tags: ['tag1', 'tag2'],
    archived: false,
    createdBy: 1,
    updatedAt: 1700000000000,
    lastUpdatedByData: { id: 2, name: 'User2' },
    fieldValueDetails: {},
  }

  const defaultProps = {
    index: 0,
    columnWidths: [100, 200],
    moduleName: 'contract',
    item: { ...defaultItem },
    selectedItemIds: [],
    activeItem: undefined,
    onRowClick: vi.fn(),
    toggleSelectItem: vi.fn(),
    update: vi.fn(),
    view: 'list',
    columns: [{ key: 'name', label: 'Name' }],
    vendorList: [
      { id: 20, name: 'V001', displayName: 'Acme Corp' },
      { id: 30, name: 'V002', displayName: 'Other Corp' },
    ],
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (options = {}) =>
    shallowMount(ListTableRow, {
      global: {
        plugins: [createPinia()],
        provide: {
          activeTechniciansContext: { activeTechnicians: [] },
        },
      },
      props: { ...defaultProps },
      ...options,
    })

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has defineOptions with name TableListRow and inheritAttrs false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$options.name).toBe('TableListRow')
    expect(wrapper.vm.$options.inheritAttrs).toBe(false)
  })

  it('calls onRowClick when the row is clicked', async () => {
    const onRowClick = vi.fn()
    const wrapper = mountComponent({
      props: { ...defaultProps, onRowClick },
    })
    await wrapper.find('tr').trigger('click')
    expect(onRowClick).toHaveBeenCalledWith(defaultProps.item)
  })

  it('applies active-item class when item is selected', () => {
    const wrapper = mountComponent({
      props: { ...defaultProps, selectedItemIds: [1] },
    })
    expect(wrapper.find('tr').classes()).toContain('active-item')
  })

  it('applies active-item class when item is activeItem', () => {
    const wrapper = mountComponent({
      props: { ...defaultProps, activeItem: { id: 1 } },
    })
    expect(wrapper.find('tr').classes()).toContain('active-item')
  })

  // vendorName computed
  it('returns vendor name when vendorId matches a vendor in vendorList', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.vendorName).toBe('V001: Acme Corp')
  })

  it('returns --- when vendorId does not match any vendor', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        item: { ...defaultItem, vendorId: 999 },
      },
    })
    expect(wrapper.vm.vendorName).toBe('---')
  })

  it('returns --- when vendorId is falsy', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        item: { ...defaultItem, vendorId: 0 },
      },
    })
    expect(wrapper.vm.vendorName).toBe('---')
  })

  // isContractCancelled computed
  it('isContractCancelled is true when item is archived', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        item: { ...defaultItem, archived: true },
      },
    })
    expect(wrapper.vm.isContractCancelled).toBe(true)
  })

  it('isContractCancelled is true when contractStatus is cancelled', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        item: { ...defaultItem, contractStatus: 'cancelled' },
      },
    })
    expect(wrapper.vm.isContractCancelled).toBe(true)
  })

  it('isContractCancelled is false when not archived and status is active', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.isContractCancelled).toBe(false)
  })

  // Column rendering tests
  it('renders ResourceListTitle for name column', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        columns: [{ key: 'name', label: 'Name' }],
      },
    })
    const title = wrapper.findComponent({ name: 'ResourceListTitle' })
    expect(title.exists()).toBe(true)
  })

  it('renders displayName text for displayName column', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        columns: [{ key: 'displayName', label: 'Display Name' }],
      },
    })
    expect(wrapper.text()).toContain('Test Contract')
  })

  it('renders ContractTypePicker for contractTypeId column', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        columns: [{ key: 'contractTypeId', label: 'Type' }],
      },
    })
    const picker = wrapper.findComponent({ name: 'ContractTypePicker' })
    expect(picker.exists()).toBe(true)
  })

  it('renders ContractStatusPicker for contractStatus column', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        columns: [{ key: 'contractStatus', label: 'Status' }],
      },
    })
    const picker = wrapper.findComponent({ name: 'ContractStatusPicker' })
    expect(picker.exists()).toBe(true)
  })

  it('renders contractNumber or --- for contractNumber column', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        columns: [{ key: 'contractNumber', label: 'Number' }],
      },
    })
    expect(wrapper.text()).toContain('CN-100')
  })

  it('renders --- when contractNumber is empty', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        item: { ...defaultItem, contractNumber: '' },
        columns: [{ key: 'contractNumber', label: 'Number' }],
      },
    })
    expect(wrapper.text()).toContain('---')
  })

  it('renders formatted date for activationStartTime column', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        columns: [{ key: 'activationStartTime', label: 'Start' }],
      },
    })
    expect(wrapper.text()).toContain('formatted-date')
  })

  it('renders --- when activationStartTime is falsy', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        item: { ...defaultItem, activationStartTime: 0 },
        columns: [{ key: 'activationStartTime', label: 'Start' }],
      },
    })
    expect(wrapper.text()).toContain('---')
  })

  it('renders formatted date for activationEndTime column', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        columns: [{ key: 'activationEndTime', label: 'End' }],
      },
    })
    expect(wrapper.text()).toContain('formatted-date')
  })

  it('renders --- when activationEndTime is falsy', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        item: { ...defaultItem, activationEndTime: 0 },
        columns: [{ key: 'activationEndTime', label: 'End' }],
      },
    })
    expect(wrapper.text()).toContain('---')
  })

  it('renders formatted date for renewalDate column', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        columns: [{ key: 'renewalDate', label: 'Renewal' }],
      },
    })
    expect(wrapper.text()).toContain('formatted-date')
  })

  it('renders --- when renewalDate is falsy', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        item: { ...defaultItem, renewalDate: 0 },
        columns: [{ key: 'renewalDate', label: 'Renewal' }],
      },
    })
    expect(wrapper.text()).toContain('---')
  })

  it('renders formatted currency for maintainceCost column', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        columns: [{ key: 'maintainceCost', label: 'Cost' }],
      },
    })
    expect(mockFormatCurrency).toHaveBeenCalledWith(100, 1, 'code')
    expect(wrapper.text()).toContain('$100')
  })

  it('renders --- when maintainceCost is falsy', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        item: { ...defaultItem, maintainceCost: 0 },
        columns: [{ key: 'maintainceCost', label: 'Cost' }],
      },
    })
    expect(wrapper.text()).toContain('---')
  })

  it('renders vendorName for vendorId column', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        columns: [{ key: 'vendorId', label: 'Vendor' }],
      },
    })
    expect(wrapper.text()).toContain('V001: Acme Corp')
  })

  it('renders joined tags for tags column', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        columns: [{ key: 'tags', label: 'Tags' }],
      },
    })
    expect(wrapper.text()).toContain('tag1, tag2')
  })

  it('renders --- when tags are empty', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        item: { ...defaultItem, tags: [] },
        columns: [{ key: 'tags', label: 'Tags' }],
      },
    })
    expect(wrapper.text()).toContain('---')
  })

  it('renders ListTableCustomFieldValue for numeric column keys', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        columns: [{ key: '123', label: 'Custom Field' }],
      },
    })
    const customField = wrapper.findComponent({ name: 'ListTableCustomFieldValue' })
    expect(customField.exists()).toBe(true)
  })

  it('renders formatted date for updatedTime column', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        columns: [{ key: 'updatedTime', label: 'Updated' }],
      },
    })
    expect(mockDatetime).toHaveBeenCalledWith(defaultItem.updatedAt)
    expect(wrapper.text()).toContain('formatted-date')
  })

  it('renders "Column Slot Missing!" for unknown column key', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        columns: [{ key: 'unknownColumn', label: 'Unknown' }],
      },
    })
    expect(wrapper.text()).toContain('Column Slot Missing!')
  })
})
