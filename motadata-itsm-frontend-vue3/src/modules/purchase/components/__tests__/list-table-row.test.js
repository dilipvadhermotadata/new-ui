import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: () => ({ path: '/' }) }),
}))

vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({ formatCurrency: (val) => `$${val}` }),
}))

vi.mock('@/filters/datetime', () => ({
  default: (val) => `dt(${val})`,
}))

vi.mock('../../helpers/status', () => ({
  getPurchaseStatusSystemName: { closed: 'Closed', cancelled: 'Cancelled' },
}))

const purchaseStatuses = [
  { id: 1, systemName: 'Generated' },
  { id: 8, systemName: 'Closed' },
  { id: 9, systemName: 'Cancelled' },
]

vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({
    findStatusFromId: (moduleName, id) =>
      moduleName === 'purchase' ? purchaseStatuses.find((s) => s.id === id) : undefined,
  }),
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))

vi.mock('@/components/table/list-table-custom-field-value.vue', () => ({
  default: { name: 'ListTableCustomFieldValue', template: '<div />' },
}))

vi.mock('@/components/data-picker/cost-center-picker.vue', () => ({
  default: { name: 'CostCenterPicker', props: ['disabled'], template: '<div />' },
}))

vi.mock('@/components/data-picker/gl-code-picker.vue', () => ({
  default: { name: 'GlCodePicker', props: ['disabled'], template: '<div />' },
}))

import ListTableRow from '../list-table-row.vue'

const baseProps = (overrides = {}) => ({
  index: 0,
  columnWidths: [],
  moduleName: 'purchase',
  item: { id: 1, name: 'p1', archived: false, vendorId: null, ...overrides.item },
  selectedItemIds: [],
  activeItem: undefined,
  onRowClick: vi.fn(),
  toggleSelectItem: vi.fn(),
  update: vi.fn(),
  view: 'list',
  columns: [],
  vendorList: [],
  ...overrides,
})

describe('ListTableRow', () => {
  it('mounts', () => {
    const wrapper = shallowMount(ListTableRow, { props: baseProps() })
    expect(wrapper.exists()).toBe(true)
  })

  it('vendorName returns --- when no vendorId', () => {
    const wrapper = shallowMount(ListTableRow, { props: baseProps() })
    expect(wrapper.vm.$.setupState.vendorName).toBe('---')
  })

  it('vendorName returns vendor display when found', () => {
    const wrapper = shallowMount(ListTableRow, {
      props: baseProps({
        item: { id: 1, vendorId: 10, archived: false },
        vendorList: [{ id: 10, name: 'V', displayName: 'Vendor10' }],
      }),
    })
    expect(wrapper.vm.$.setupState.vendorName).toBe('V: Vendor10')
  })

  it('vendorName returns --- when vendor not found in list', () => {
    const wrapper = shallowMount(ListTableRow, {
      props: baseProps({ item: { id: 1, vendorId: 10, archived: false }, vendorList: [] }),
    })
    expect(wrapper.vm.$.setupState.vendorName).toBe('---')
  })

  it('isPurchaseDisabled true when archived', () => {
    const wrapper = shallowMount(ListTableRow, {
      props: baseProps({ item: { id: 1, archived: true } }),
    })
    expect(wrapper.vm.$.setupState.isPurchaseDisabled).toBe(true)
  })

  it('isPurchaseDisabled true when status resolved from statusId is Closed', () => {
    const wrapper = shallowMount(ListTableRow, {
      props: baseProps({ item: { id: 1, archived: false, statusId: 8 } }),
    })
    expect(wrapper.vm.$.setupState.isPurchaseDisabled).toBe(true)
  })

  it('isPurchaseDisabled true when status resolved from statusId is Cancelled', () => {
    const wrapper = shallowMount(ListTableRow, {
      props: baseProps({ item: { id: 1, archived: false, statusId: 9 } }),
    })
    expect(wrapper.vm.$.setupState.isPurchaseDisabled).toBe(true)
  })

  it('isPurchaseDisabled false for an open, non-archived purchase', () => {
    const wrapper = shallowMount(ListTableRow, {
      props: baseProps({ item: { id: 1, archived: false, statusId: 1 } }),
    })
    expect(wrapper.vm.$.setupState.isPurchaseDisabled).toBe(false)
  })

  it('purchaseStatus resolves system name from statusId', () => {
    const wrapper = shallowMount(ListTableRow, {
      props: baseProps({ item: { id: 1, archived: false, statusId: 8 } }),
    })
    expect(wrapper.vm.$.setupState.purchaseStatus).toBe('Closed')
  })

  it('purchaseStatus empty when statusId is unknown', () => {
    const wrapper = shallowMount(ListTableRow, {
      props: baseProps({ item: { id: 1, archived: false, statusId: 999 } }),
    })
    expect(wrapper.vm.$.setupState.purchaseStatus).toBe('')
  })

  it('purchaseStatus empty when not provided', () => {
    const wrapper = shallowMount(ListTableRow, { props: baseProps() })
    expect(wrapper.vm.$.setupState.purchaseStatus).toBe('')
  })

  it.each([
    [8, true],
    [9, true],
    [1, false],
  ])(
    'technician, cost center and GL code pickers for statusId %s: disabled=%s',
    (statusId, disabled) => {
      const wrapper = shallowMount(ListTableRow, {
        props: baseProps({
          columns: [{ key: 'technicianId' }, { key: 'costCenter' }, { key: 'glCode' }],
          item: { id: 1, archived: false, statusId },
        }),
        global: {
          stubs: {
            FlotoTechnicianPicker: {
              name: 'FlotoTechnicianPicker',
              props: ['disabled'],
              template: '<div />',
            },
          },
        },
      })
      expect(wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).props('disabled')).toBe(
        disabled
      )
      expect(wrapper.findComponent({ name: 'CostCenterPicker' }).props('disabled')).toBe(disabled)
      expect(wrapper.findComponent({ name: 'GlCodePicker' }).props('disabled')).toBe(disabled)
    }
  )

  it('renders columns array', () => {
    const wrapper = shallowMount(ListTableRow, {
      props: baseProps({
        columns: [
          { key: 'name' },
          { key: 'displayName' },
          { key: 'statusId' },
          { key: 'orderNumber' },
          { key: 'totalCost' },
          { key: 'createdAt' },
        ],
        item: {
          id: 1,
          name: 'X',
          displayName: 'XX',
          archived: false,
          totalCost: 100,
          currencyId: 1,
          createdAt: 't',
        },
      }),
    })
    expect(wrapper.exists()).toBe(true)
  })
})
